import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// These components belong to the reconciliation tool, not the split calculator.
export const foreignClasses = new Set(['encoding', 'source', 'file-label', 'mapping', 'stats', 'stat', 'toolbar', 'badge', 'pagination']);
export function auditStyles(source) {
  const errors = [], seen = new Set();
  const root = postcss.parse(source);
  root.walkRules(rule => {
    const selectors = selectorParser().astSync(rule.selector);
    selectors.walk(node => {
      if ((node.type === 'class' && foreignClasses.has(node.value)) || (node.type === 'id' && node.value === 'run') || (node.type === 'tag' && node.value === 'aside')) errors.push(`foreign component selector: ${rule.selector}`);
    });
    const contexts = [];
    for (let parent = rule.parent; parent && parent.type !== 'root'; parent = parent.parent) contexts.unshift(`@${parent.name} ${parent.params}`);
    const individualSelectors = selectors.nodes.map(selector => selectorParser().processSync(selector.toString().trim(), { lossless: false }));
    for (const selector of individualSelectors) {
      for (const declaration of rule.nodes.filter(node => node.type === 'decl')) {
        const key = JSON.stringify([contexts, selector, declaration.prop]);
        if (seen.has(key)) errors.push(`duplicate property authority: ${contexts.join('/')} ${selector} ${declaration.prop}`);
        seen.add(key);
      }
    }
  });
  return [...new Set(errors)];
}
export async function auditProject() {
  const errors = auditStyles(await readFile(new URL('../src/style.css', import.meta.url), 'utf8'));
  const compatibility = postcss.parse(await readFile(new URL('../src/split.css', import.meta.url), 'utf8'));
  if (compatibility.nodes.some(node => node.type !== 'comment')) errors.push('split.css is a legacy public URL, not a second stylesheet implementation');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const links = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(match => match[1]);
  if (JSON.stringify(links) !== JSON.stringify(['./src/style.css'])) errors.push('the page must load exactly one canonical stylesheet');
  return errors;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = await auditProject();
  if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
  else console.log('Stylesheet checks passed: canonical file, component ownership and one property authority per selector/context.');
}
