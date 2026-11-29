import test from 'node:test';
import assert from 'node:assert/strict';
import { auditStyles, auditProject } from '../scripts/check-styles.mjs';

test('actual stylesheet has one authority and no copied foreign components', async () => { assert.deepEqual(await auditProject(), []); });
test('stylesheet guard rejects reintroduced reconciliation components and duplicate rules', () => {
  for (const source of ['.stats {color:red}', '.mapping select {color:red}', 'aside {color:red}', '#run {display:block}']) assert.match(auditStyles(source).join(' '), /foreign component/);
  assert.match(auditStyles('.editor {padding:1px}.editor {padding:2px}').join(' '), /duplicate property authority/);
});
test('responsive and interaction states remain distinct legitimate styling contexts', () => {
  assert.deepEqual(auditStyles('.editor {padding:1px}@media(max-width:760px){.editor {padding:2px}}button {color:black}button:disabled{color:gray}'), []);
});

test('selector lists cannot hide overlapping property authorities', () => {
  for (const source of ['.editor,.report {padding:1px} .editor {padding:2px}', '.editor,.report {padding:1px} .report,.editor {padding:2px}', '.editor, .report {padding:1px} .report {padding:2px}']) {
    assert.match(auditStyles(source).join(' '), /duplicate property authority/);
  }
  assert.deepEqual(auditStyles('.editor,.report {padding:1px} @media(max-width:760px){.editor{padding:2px}} :is(.editor,.report){color:red}'), []);
});
