import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
// This is a public-contract baseline, deliberately independent of the manifest.
const contract = {
  '/index.html': 'text/html; charset=utf-8',
  '/src/app.js': 'text/javascript; charset=utf-8',
  '/src/core.js': 'text/javascript; charset=utf-8',
  '/src/style.css': 'text/css; charset=utf-8',
  '/src/split.css': 'text/css; charset=utf-8',
  '/examples/platform.json': 'application/json; charset=utf-8'
};

test('build and HTTP server preserve public assets, dependency closure and private-file exclusion', async () => {
  // Reproduce an incremental build after an old asset was removed from source.
  await mkdir(new URL('../dist/removed-feature/', import.meta.url), { recursive: true });
  await writeFile(new URL('../dist/removed-feature/stale.js', import.meta.url), 'obsolete');
  await writeFile(new URL('../dist/.env', import.meta.url), 'synthetic build sentinel');
  const build = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: root, encoding: 'utf8', timeout: 30000 });
  assert.equal(build.status, 0, build.stderr);
  const publishedFiles = [];
  async function collect(directory, prefix = '') {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.isDirectory()) await collect(new URL(entry.name + '/', directory), prefix + entry.name + '/');
      else publishedFiles.push('/' + prefix + entry.name);
    }
  }
  await collect(new URL('../dist/', import.meta.url));
  assert.deepEqual(publishedFiles.sort(), Object.keys(contract).sort(), 'only the public contract may remain in dist');
  const child = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: root, env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let diagnostics = '';
  child.stderr.on('data', data => { diagnostics += data; });
  const stopped = new Promise(resolve => child.once('exit', resolve));
  try {
    const origin = await new Promise((resolve, reject) => {
      let output = '';
      const timer = setTimeout(() => reject(new Error('server readiness timeout: ' + diagnostics)), 10000);
      child.stdout.on('data', data => {
        output += data;
        const match = output.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) { clearTimeout(timer); resolve(match[0]); }
      });
      child.once('exit', code => { clearTimeout(timer); reject(new Error('server exited ' + code + ': ' + diagnostics)); });
      child.once('error', error => { clearTimeout(timer); reject(error); });
    });
    for (const [pathname, mime] of Object.entries(contract)) {
      const response = await fetch(origin + pathname);
      assert.equal(response.status, 200, pathname);
      assert.equal(response.headers.get('content-type'), mime);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const expected = await readFile(new URL('..' + pathname, import.meta.url));
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), expected, pathname);
      assert.deepEqual(await readFile(new URL('../dist' + pathname, import.meta.url)), expected, 'distribution: ' + pathname);
    }
    assert.equal((await fetch(origin + '/')).status, 200);
    for (const pathname of ['/.env', '/.git/config', '/package.json', '/scripts/site-config.mjs', '/%2e%2e/.git/config', '/not-found']) {
      assert.equal((await fetch(origin + pathname)).status, 404, pathname);
    }
    const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
    for (const match of html.matchAll(/(?:src|href)="(\.[^"]+)"/g)) {
      const dependency = new URL(match[1], origin + '/index.html').pathname;
      assert.equal((await fetch(origin + dependency)).status, 200, 'HTML dependency: ' + dependency);
    }
    for (const pathname of ['/src/app.js', '/src/core.js']) {
      const code = await readFile(new URL('..' + pathname, import.meta.url), 'utf8');
      for (const match of code.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
        const dependency = new URL(match[1], origin + pathname).pathname;
        assert.equal((await fetch(origin + dependency)).status, 200, 'module dependency: ' + dependency);
      }
    }
  } finally { child.kill(); await stopped; }
});
