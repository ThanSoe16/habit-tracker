import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const fixture = {
  native: true,
  events: [],
  writeError: null,
  shareError: null,
};
globalThis.nativeExportFixture = fixture;
globalThis.FileReader = undefined;
globalThis.document = undefined;
const modules = {
  '@capacitor/core': `export const Capacitor = {
    isNativePlatform: () => globalThis.nativeExportFixture.native,
  };`,
  '@capacitor/filesystem': `export const Directory = { Cache: 'CACHE' };
    export const Filesystem = {
      async writeFile(options) {
        const fixture = globalThis.nativeExportFixture;
        fixture.events.push(['write', options]);
        if (fixture.writeError) throw fixture.writeError;
        return { uri: 'file:///cache/' + options.path };
      },
      async rmdir(options) { globalThis.nativeExportFixture.events.push(['remove', options]); },
    };`,
  '@capacitor/share': `export const Share = {
    async share(options) {
      const fixture = globalThis.nativeExportFixture;
      fixture.events.push(['share', options]);
      if (fixture.shareError) throw fixture.shareError;
    },
  };`,
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (modules[specifier])
      return {
        url: `data:text/javascript,${encodeURIComponent(modules[specifier])}`,
        shortCircuit: true,
      };
    return nextResolve(specifier, context);
  },
});
const { exportFile } = await import('../src/lib/native/export-file.ts');

test.beforeEach((t) => {
  fixture.native = true;
  fixture.events = [];
  fixture.writeError = null;
  fixture.shareError = null;
  t.mock.property(
    globalThis,
    'FileReader',
    class {
      readAsDataURL(blob) {
        void blob.arrayBuffer().then((buffer) => {
          this.result = `data:${blob.type};base64,${Buffer.from(buffer).toString('base64')}`;
          this.onload();
        });
      }
    },
  );
});

test('native exports preserve bytes, use private cache, and remove the temporary directory', async () => {
  assert.equal(await exportFile(new Blob(['synthetic PDF']), 'statement.pdf'), 'shared');
  const [[write, options], [share, sheet], [remove, cleanup]] = fixture.events;
  assert.equal(write, 'write');
  assert.equal(options.directory, 'CACHE');
  assert.equal(Buffer.from(options.data, 'base64').toString(), 'synthetic PDF');
  assert.equal(share, 'share');
  assert.equal(sheet.files[0], `file:///cache/${options.path}`);
  assert.equal(remove, 'remove');
  assert.equal(cleanup.path, options.path.slice(0, options.path.lastIndexOf('/')));
  assert.equal(cleanup.recursive, true);
});

test('cancelling the share sheet cleans up without reporting a successful export', async () => {
  fixture.shareError = new Error('Share canceled');
  assert.equal(await exportFile(new Blob(['{}']), 'backup.json'), 'cancelled');
  assert.deepEqual(
    fixture.events.map(([event]) => event),
    ['write', 'share', 'remove'],
  );
});

test('a share failure is reported after cleaning up the private file', async () => {
  fixture.shareError = new Error('Share unavailable');
  await assert.rejects(exportFile(new Blob(['image']), 'report.png'), /Share unavailable/);
  assert.equal(fixture.events.at(-1)[0], 'remove');
});

test('a failed file save never opens the share sheet', async () => {
  fixture.writeError = new Error('Disk full');
  await assert.rejects(exportFile(new Blob(['{}']), 'backup.json'), /Disk full/);
  assert.deepEqual(
    fixture.events.map(([event]) => event),
    ['write'],
  );
});

test('the website downloads through a temporary link and releases the blob URL', async (t) => {
  fixture.native = false;
  const link = {
    click() {
      fixture.events.push(['click', this.download, this.href]);
    },
    remove() {
      fixture.events.push(['remove-link']);
    },
  };
  t.mock.property(globalThis, 'document', {
    createElement: () => link,
    body: { appendChild() {} },
  });
  t.mock.method(URL, 'createObjectURL', () => 'blob:synthetic-export');
  t.mock.method(URL, 'revokeObjectURL', (url) => fixture.events.push(['revoke', url]));
  t.mock.method(globalThis, 'setTimeout', (callback) => callback());
  assert.equal(await exportFile(new Blob(['{}']), 'backup.json'), 'downloaded');
  assert.deepEqual(fixture.events, [
    ['click', 'backup.json', 'blob:synthetic-export'],
    ['remove-link'],
    ['revoke', 'blob:synthetic-export'],
  ]);
});
