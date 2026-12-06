import test from 'node:test';
import assert from 'node:assert/strict';
import { createJSONStorage } from 'zustand/middleware';

// Supply device storage before importing the persisted store; no real account is used.
const disk = new Map();
const deviceStorage = {
  getItem: (key) => disk.get(key) ?? null,
  setItem: (key, value) => disk.set(key, value),
  removeItem: (key) => disk.delete(key),
};
Object.defineProperty(globalThis, 'localStorage', { value: deviceStorage, configurable: true });
globalThis.window = { localStorage: deviceStorage, dispatchEvent() {} };
const { budgetService } = await import('../src/features/budget/services/supabase.ts');
const { useSettingsSync } = await import('../src/features/settings/sync-status.ts');
const { setIdentityScope, partitionIdentityStores } =
  await import('../src/lib/supabase/identity-scope.ts');
const { createAccountStoreLifecycle, persistedAccountStore } =
  await import('../src/features/sync/account-store-lifecycle.ts');
const { useBudgetStore, saveGoldSale } = await import('../src/store/use-budget-store.ts');

test('opening a stale device cache never uploads it or blocks the newer cloud wallet', async (t) => {
  const userId = 'budget-hydration-test';
  const stale = {
    ...useBudgetStore.getInitialState(),
    walletBalances: { USDT: 10, THB: 20, MMK: 100, SGD: 30 },
    goldHoldings: [
      {
        id: 'synthetic-gold',
        kyat: 1,
        pae: 0,
        yway: 0,
        buyPrice: 200,
        currency: 'MMK',
        purchaseDate: '2026-01-01',
        status: 'holding',
      },
    ],
  };
  disk.set(`budget:${userId}`, JSON.stringify({ state: stale, version: 0 }));
  useBudgetStore.persist.setOptions({ storage: createJSONStorage(() => deviceStorage) });
  setIdentityScope(userId);
  useSettingsSync.setState(useSettingsSync.getInitialState(), true);
  t.after(() => setIdentityScope(null));
  const writes = [];
  for (const name of ['upsertWalletBalances', 'upsertGoldHoldings', 'upsertSettings']) {
    t.mock.method(budgetService, name, async (...args) => writes.push([name, ...args]));
  }
  const lifecycle = createAccountStoreLifecycle({
    budget: async () => persistedAccountStore(useBudgetStore, 'budget'),
  });
  lifecycle.selectAccount(userId);
  await lifecycle.prepare(['budget'], userId);
  assert.equal(useBudgetStore.getState().walletBalances.MMK, 100);
  assert.equal(useSettingsSync.getState().budget.status, 'idle', 'hydration is a read, not a save');
  const remote = {
    walletBalances: { ...stale.walletBalances, MMK: 400 },
    goldHoldings: [
      { ...stale.goldHoldings[0], status: 'sold', sellPrice: 300, soldDate: '2026-02-01' },
    ],
  };
  const read = t.mock.method(budgetService, 'fetchBudgetData', async () => remote);
  await useBudgetStore.getState().fetchFromSupabase(['wallets', 'gold']);
  assert.equal(read.mock.callCount(), 1);
  assert.equal(useBudgetStore.getState().walletBalances.MMK, 400);
  assert.equal(useBudgetStore.getState().goldHoldings[0].status, 'sold');
  assert.deepEqual(writes, []);
  assert.equal(
    useSettingsSync.getState().budget.status,
    'idle',
    'cloud reads must not echo writes',
  );
});

const holding = {
  id: 'synthetic-sale',
  kyat: 1,
  pae: 0,
  yway: 0,
  buyPrice: 200,
  currency: 'MMK',
  purchaseDate: '2026-01-01',
  status: 'holding',
};
async function prepareSale(t, account) {
  setIdentityScope(account);
  await useBudgetStore.persist.rehydrate();
  partitionIdentityStores(() =>
    useBudgetStore.setState(
      {
        ...useBudgetStore.getInitialState(),
        walletBalances: { USDT: 0, THB: 0, MMK: 100, SGD: 0 },
        goldHoldings: [holding],
      },
      true,
    ),
  );
  t.after(() => setIdentityScope(null));
}

test('a sale waits for both cloud writes and a duplicate confirmation never credits twice', async (t) => {
  await prepareSale(t, 'sale-confirmation');
  let finishWallet, finishGold;
  const wallets = t.mock.method(
    budgetService,
    'upsertWalletBalances',
    () =>
      new Promise((resolve) => {
        finishWallet = resolve;
      }),
  );
  const gold = t.mock.method(
    budgetService,
    'upsertGoldHoldings',
    () =>
      new Promise((resolve) => {
        finishGold = resolve;
      }),
  );
  let finished = false;
  const saving = saveGoldSale(holding.id, 300, '2026-02-01').then(() => {
    finished = true;
  });
  assert.equal(useBudgetStore.getState().walletBalances.MMK, 400);
  assert.equal(useSettingsSync.getState().budget.status, 'saving');
  finishWallet();
  await new Promise(setImmediate);
  assert.equal(finished, false, 'wallet success alone cannot confirm the sale');
  finishGold();
  await saving;
  assert.equal(useSettingsSync.getState().budget.status, 'saved');
  await saveGoldSale(holding.id, 300, '2026-02-01');
  assert.equal(useBudgetStore.getState().walletBalances.MMK, 400);
  assert.equal(wallets.mock.callCount(), 1);
  assert.equal(gold.mock.callCount(), 1);
});

test('a partially failed sale stays pending and retry saves without adding proceeds again', async (t) => {
  await prepareSale(t, 'sale-retry');
  let fail = true;
  const balances = [];
  t.mock.method(budgetService, 'upsertWalletBalances', async (wallets) => {
    balances.push(wallets.MMK);
    if (fail) throw new Error('Wallet upload failed');
  });
  t.mock.method(budgetService, 'upsertGoldHoldings', async () => {});
  await assert.rejects(saveGoldSale(holding.id, 300, '2026-02-01'), /Wallet upload failed/);
  assert.equal(useSettingsSync.getState().budget.status, 'error');
  assert.equal(useBudgetStore.getState().walletBalances.MMK, 400);
  fail = false;
  await saveGoldSale(holding.id, 300, '2026-02-01');
  assert.equal(useBudgetStore.getState().walletBalances.MMK, 400);
  assert.deepEqual(balances, [400, 400]);
  assert.equal(useSettingsSync.getState().budget.status, 'saved');
});

test('invalid sale details leave the wallet and record unchanged', async (t) => {
  await prepareSale(t, 'sale-validation');
  const initial = useBudgetStore.getState();
  for (const [price, date] of [
    [Infinity, '2026-02-01'],
    [300, 'invalid'],
    [300, '2025-01-01'],
  ]) {
    await assert.rejects(saveGoldSale(holding.id, price, date));
    assert.equal(useBudgetStore.getState(), initial);
  }
});

async function fakeBudgetCloud(t, rows, userId) {
  const { createClient } = await import('@supabase/supabase-js');
  const { accountService } = await import('../src/lib/supabase/account-client.ts');
  // Exercise the real services and Supabase SDK against a synthetic HTTP boundary.
  // This verifies payloads and readback, not production writes or database RLS.
  const requests = [];
  const client = createClient('https://budget-sync-test.supabase.co', 'test-key', {
    accessToken: async () => 'synthetic-token',
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input));
        const table = url.pathname.split('/').at(-1);
        assert.ok(table in rows, `Unexpected table: ${table}`);
        if (init.method === 'POST') {
          const records = JSON.parse(init.body);
          requests.push({ table, records, conflict: url.searchParams.get('on_conflict') });
          const key = table === 'current_budget' ? 'currency' : 'id';
          for (const record of Array.isArray(records) ? records : [records]) {
            const index = rows[table].findIndex((row) => row[key] === record[key]);
            if (index < 0) rows[table].push(record);
            else rows[table][index] = { ...rows[table][index], ...record };
          }
          return new Response(null, { status: 201 });
        }
        assert.equal(init.method, 'GET');
        return Response.json(rows[table], {
          headers: { 'content-range': `0-${rows[table].length - 1}/${rows[table].length}` },
        });
      },
    },
  });
  t.mock.method(accountService, 'getClient', async () => ({
    userId,
    supabase: client,
  }));
  return requests;
}

test('the full sale proceeds reach Supabase payloads and a second device reads the increased main balance', async (t) => {
  await prepareSale(t, 'sale-cloud-roundtrip');
  const requests = await fakeBudgetCloud(
    t,
    {
      current_budget: [{ currency: 'MMK', balance: 100 }],
      gold_holdings: [{ id: holding.id, status: 'holding' }],
    },
    'sale-cloud-roundtrip',
  );
  await saveGoldSale(holding.id, 300, '2026-02-01');
  const wallet = requests.find((request) => request.table === 'current_budget');
  assert.equal(wallet.conflict, 'user_id,currency');
  assert.equal(wallet.records[0].balance, 400, 'credit all 300 proceeds, not just the 100 profit');
  assert.equal(wallet.records[0].currency, 'MMK');
  const gold = requests.find((request) => request.table === 'gold_holdings');
  assert.equal(gold.records[0].status, 'sold');
  assert.equal(gold.records[0].sell_price, 300);
  assert.equal(gold.records[0].sold_date, '2026-02-01');
  partitionIdentityStores(() => useBudgetStore.setState(useBudgetStore.getInitialState(), true));
  await useBudgetStore.getState().fetchFromSupabase(['wallets', 'gold']);
  assert.equal(useBudgetStore.getState().walletBalances.MMK, 400);
  assert.equal(useBudgetStore.getState().goldHoldings[0].status, 'sold');
  assert.equal(requests.length, 2, 'loading on another device must never echo cached writes');
});

test('Budget settings save balances and display currency through debounced Supabase API calls', async (t) => {
  await prepareSale(t, 'budget-settings-api');
  const rows = {
    current_budget: [{ currency: 'MMK', balance: 100 }],
    budget_settings: [
      { id: 'default_settings', default_currency: 'USDT', last_processed_month: '' },
    ],
  };
  const requests = await fakeBudgetCloud(t, rows, 'budget-settings-api');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  // This is the store action invoked by Save balances, after form validation.
  useBudgetStore.getState().importBudgetData({
    walletBalances: { ...useBudgetStore.getState().walletBalances, MMK: 450 },
  });
  assert.equal(requests.length, 0, 'the change is queued before the debounce finishes');
  t.mock.timers.tick(250);
  await new Promise(setImmediate);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].table, 'current_budget');
  assert.deepEqual(
    requests[0].records.map(({ currency, balance }) => ({ currency, balance })),
    [{ currency: 'MMK', balance: 450 }],
  );
  assert.equal(useSettingsSync.getState().budget.status, 'saved');
  // The currency selector autosaves, without needing Save balances.
  useBudgetStore.getState().setCurrency('THB');
  t.mock.timers.tick(250);
  await new Promise(setImmediate);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].table, 'budget_settings');
  assert.equal(requests[1].records.id, 'default_settings');
  assert.equal(requests[1].records.default_currency, 'THB');
  assert.equal(useSettingsSync.getState().budget.status, 'saved');
  assert.equal(rows.current_budget[0].balance, 450, 'display currency does not exchange money');
  partitionIdentityStores(() => useBudgetStore.setState(useBudgetStore.getInitialState(), true));
  await useBudgetStore.getState().fetchFromSupabase(['wallets', 'settings']);
  assert.equal(useBudgetStore.getState().walletBalances.MMK, 450);
  assert.equal(useBudgetStore.getState().currency, 'THB');
  assert.equal(requests.length, 2, 'reading settings does not upload them again');
});

test('concurrent confirmations wait for an already running save and account changes reject', async () => {
  const { createBudgetSyncScheduler } = await import('../src/features/budget/store/budget-sync.ts');
  setIdentityScope('waiting-account');
  let finish;
  const scheduler = createBudgetSyncScheduler(
    1000,
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  scheduler.schedule({ currency: 'MMK' }, { currency: 'USDT' });
  const first = scheduler.flushNow();
  let acknowledged = false;
  const second = scheduler.flushNow().then(() => {
    acknowledged = true;
  });
  await new Promise(setImmediate);
  assert.equal(acknowledged, false);
  const firstRejected = assert.rejects(first, /session changed/);
  const secondRejected = assert.rejects(second, /session changed/);
  setIdentityScope('replacement-account');
  finish();
  await Promise.all([firstRejected, secondRejected]);
  assert.equal(acknowledged, false);
  assert.equal(scheduler.hasPending, false);
  setIdentityScope(null);
});
