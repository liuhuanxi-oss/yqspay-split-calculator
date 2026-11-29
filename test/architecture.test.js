import test from 'node:test';
import assert from 'node:assert/strict';
import { auditModules, auditProject } from '../scripts/check-architecture.mjs';

test('actual runtime modules obey ownership and dependency boundaries', async () => {
  assert.deepEqual(await auditProject(), []);
});
test('architecture guard rejects domain I/O and transitive platform dependencies', () => {
  for (const source of ["import {readFile} from 'node:fs';", "fetch('/api')", 'globalThis.document', "import('node:fs')", 'window.location', 'process.env', 'self.fetch()', "new WebSocket('ws://example.invalid')"]) {
    assert.ok(auditModules({ 'src/core.js': source }).length > 0, source);
  }
  assert.match(auditModules({ 'src/core.js': "import './app.js'", 'src/app.js': '' }).join('\n'), /domain cannot depend/);
});
test('CLI owns Node I/O but browser and CLI adapters cannot import each other', () => {
  assert.deepEqual(auditModules({ 'bin/split.mjs': "import {readFile} from 'node:fs/promises'; process.stdout.write('ok')" }), []);
  assert.match(auditModules({ 'src/app.js': "import '../bin/split.mjs'", 'bin/split.mjs': '' }).join('\n'), /adapter cannot depend/);
  assert.match(auditModules({ 'src/app.js': '', 'bin/split.mjs': "import '../src/app.js'" }).join('\n'), /adapter cannot depend/);
});
test('architecture guard checks re-exports, dynamic imports, missing modules and ownership', () => {
  for (const source of ["export * from 'node:fs'", 'import(name)', "import './missing.js'"]) assert.ok(auditModules({ 'src/core.js': source }).length > 0);
  assert.match(auditModules({ 'src/new-module.js': '' }).join('\n'), /no declared owner/);
});
test('cycles are rejected even when every module has a valid layer', () => {
  const sources = { 'src/a.js': "import './b.js'", 'src/b.js': "export * from './a.js'" };
  assert.match(auditModules(sources, { 'src/a.js': 'domain', 'src/b.js': 'domain' }).join('\n'), /dependency cycle/);
});
test('ordinary data keys, strings and comments are not platform references', () => {
  const source = "// document is a data label\nconst x = {document: 'window'}; x.process; export const note = x.document;";
  assert.deepEqual(auditModules({ 'src/core.js': source }), []);
});

test('domain cannot own browser image, file or canvas APIs', () => {
  for (const source of ['createImageBitmap(file)', 'new Image()', 'new ImageBitmap()', 'new FileReader()', 'new OffscreenCanvas(1, 1)', 'HTMLCanvasElement.prototype', 'new File([], "x")', 'new Blob([])']) {
    assert.match(auditModules({ 'src/core.js': source }).join(' '), /domain cannot reference platform identifier/, source);
  }
});
test('CLI cannot bypass dependency ownership through CommonJS loader factories', () => {
  for (const source of ["import {createRequire} from 'node:module'; const require = createRequire(import.meta.url); require('../src/app.js');", "import * as loaders from 'node:module'; const load = loaders.createRequire(import.meta.url); load('../src/app.js');", "const module = await import('node:module');"]) {
    assert.match(auditModules({ 'bin/split.mjs': source, 'src/app.js': '' }).join(' '), /runtime loader factories are not allowed/);
  }
});
