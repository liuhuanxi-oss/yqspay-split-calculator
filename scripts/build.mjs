import { mkdir, copyFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { relative, resolve } from 'node:path';
import { assets } from './site-config.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = fileURLToPath(new URL('../dist/', import.meta.url));
if (relative(resolve(root), resolve(output)) !== 'dist') {
  throw new Error('Build output must be the project dist directory.');
}
await rm(output, { recursive: true, force: true });

for (const pathname of Object.keys(assets)) {
  const destination = new URL('../dist' + pathname, import.meta.url);
  await mkdir(new URL('./', destination), { recursive: true });
  await copyFile(new URL('..' + pathname, import.meta.url), destination);
}
console.log('Static site built in dist/');
