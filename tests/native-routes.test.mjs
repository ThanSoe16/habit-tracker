import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareNativeRoutes } from '../scripts/native-routes.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
async function files(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const name = `${prefix}${entry.name}`;
    if (entry.isDirectory())
      result.push(...(await files(resolve(directory, entry.name), `${name}/`)));
    else result.push(name);
  }
  return result;
}

test('every website page is bundled with its shared layout and assets', async (t) => {
  const target = await mkdtemp(resolve(tmpdir(), 'habit-tracker-parity-'));
  t.after(() => rm(target, { recursive: true, force: true }));
  await prepareNativeRoutes(root, target);
  const webFiles = await files(resolve(root, 'src/app'));
  for (const file of webFiles) {
    if (file.startsWith('api/') || file.includes('/[id]/')) continue;
    if (!/(page|layout|loading|error|not-found)\.tsx$/.test(file)) continue;
    const output = resolve(target, 'app', file);
    const bridge = await readFile(output, 'utf8');
    const importedPath = JSON.parse(bridge.match(/from ("[^"]+")/)[1]);
    assert.equal(resolve(dirname(output), `${importedPath}.tsx`), resolve(root, 'src/app', file));
  }
  for (const page of ['detail', 'edit'])
    assert.match(
      await readFile(resolve(target, `app/(modules)/(habit)/managements/${page}/page.tsx`), 'utf8'),
      /@\/components\/pages\/mobile\/habit-routes/,
    );
  const assets = await files(resolve(target, 'public'));
  assert.ok(assets.includes('reminder.wav'));
  assert.ok(assets.includes('logo/196.png'));
  assert.ok(!assets.includes('sw.js'));
  assert.ok(!assets.includes('sw.js.map'));
  const page = resolve(target, 'app/layout.tsx');
  const before = (await stat(page)).mtimeMs;
  const stale = resolve(target, 'app/removed/page.tsx');
  await mkdir(dirname(stale), { recursive: true });
  await writeFile(stale, 'stale generated page');
  await prepareNativeRoutes(root, target);
  assert.equal((await stat(page)).mtimeMs, before, 'unchanged routes must not restart the preview');
  await assert.rejects(readFile(stale), { code: 'ENOENT' });
});

test('a new unsupported dynamic page fails the native build instead of silently disappearing', async (t) => {
  const fixture = await mkdtemp(resolve(tmpdir(), 'habit-tracker-dynamic-'));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  const page = resolve(fixture, 'src/app/example/[record]/page.tsx');
  await mkdir(dirname(page), { recursive: true });
  await writeFile(page, 'export default function Page() { return null; }');
  await assert.rejects(
    prepareNativeRoutes(fixture, resolve(fixture, 'native')),
    /static native adapter/,
  );
});
