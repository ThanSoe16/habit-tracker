import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { prepareNativeRoutes } from './native-routes.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const nextRequire = createRequire(require.resolve('next/package.json'));
const { loadEnvConfig } = nextRequire('@next/env');
const mode = process.argv[2];
if (!['build', 'dev', 'prepare'].includes(mode)) throw new Error('Expected build, dev or prepare.');
loadEnvConfig(root, mode === 'dev');
const target = resolve(root, 'native/mobile');
await prepareNativeRoutes(root, target);
if (mode !== 'prepare') {
  const args = [require.resolve('next/dist/bin/next'), mode, 'native/mobile', '--webpack'];
  if (mode === 'dev') args.push('--hostname', '127.0.0.1', '--port', '1421');
  const child = spawn(process.execPath, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, NEXT_PUBLIC_NATIVE_APP: 'true', NEXT_PUBLIC_MOBILE_APP: 'true' },
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
  child.on('exit', (code) => {
    process.exitCode = code ?? 1;
  });
}
