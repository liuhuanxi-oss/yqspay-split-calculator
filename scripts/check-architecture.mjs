import { parse } from 'acorn';
import { readdir, readFile } from 'node:fs/promises';
import { posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// New runtime modules must have an explicit owner; this is not a security sandbox.
export const ownership = Object.freeze({ 'src/core.js': 'domain', 'src/app.js': 'browser', 'bin/split.mjs': 'cli' });
const platformNames = new Set(['window', 'document', 'globalThis', 'self', 'global', 'navigator', 'location', 'process', 'Buffer', 'fetch', 'localStorage', 'sessionStorage', 'indexedDB', 'caches', 'Worker', 'WebSocket', 'XMLHttpRequest', 'createImageBitmap', 'Image', 'ImageBitmap', 'FileReader', 'OffscreenCanvas', 'HTMLCanvasElement', 'File', 'Blob', 'require', 'eval', 'Function']);

export function auditModules(sources, owners = ownership) {
  const errors = [], graph = new Map();
  for (const [file, source] of Object.entries(sources)) {
    const role = owners[file];
    if (!['domain', 'browser', 'cli'].includes(role)) errors.push(`${file}: runtime module has no declared owner`);
    const edges = []; graph.set(file, edges);
    let ast;
    try { ast = parse(source, { sourceType: 'module', ecmaVersion: 'latest', locations: true }); }
    catch (error) { errors.push(`${file}: ${error.message}`); continue; }
    const issue = (node, text) => errors.push(`${file}:${node.loc.start.line}: ${text}`);
    function dependency(node, specifier) {
      if (role === 'cli' && typeof specifier === 'string' && specifier.startsWith('node:')) {
        if (specifier === 'node:module') issue(node, 'runtime loader factories are not allowed; use literal ES module imports');
        return;
      }
      if (typeof specifier !== 'string' || !specifier.startsWith('.')) {
        issue(node, 'runtime imports must be literal local modules; platform/package I/O belongs at an adapter boundary'); return;
      }
      const target = posix.normalize(posix.join(posix.dirname(file), specifier));
      if (!Object.hasOwn(sources, target)) { issue(node, `dependency is missing or outside runtime source: ${target}`); return; }
      edges.push(target);
      if (role === 'domain' && owners[target] !== 'domain') issue(node, `domain cannot depend on ${owners[target] || 'unowned'} module ${target}`);
      if ((role === 'browser' && owners[target] === 'cli') || (role === 'cli' && owners[target] === 'browser')) issue(node, `${role} adapter cannot depend on ${owners[target]} adapter ${target}`);
    }
    function visit(node, parent = null, key = '') {
      if (!node || typeof node.type !== 'string') return;
      if (node.type === 'ImportDeclaration' || ((node.type === 'ExportNamedDeclaration' || node.type === 'ExportAllDeclaration') && node.source)) dependency(node, node.source.value);
      if (node.type === 'ImportExpression') dependency(node, node.source.type === 'Literal' ? node.source.value : null);
      if (role === 'domain' && node.type === 'Identifier' && platformNames.has(node.name)) {
        const propertyName = parent && !parent.computed && ((parent.type === 'MemberExpression' && key === 'property') || (parent.type === 'Property' && key === 'key' && !parent.shorthand));
        if (!propertyName) issue(node, `domain cannot reference platform identifier ${node.name}`);
      }
      for (const [childKey, value] of Object.entries(node)) {
        if (Array.isArray(value)) { for (const child of value) visit(child, node, childKey); }
        else if (value && typeof value === 'object') visit(value, node, childKey);
      }
    }
    visit(ast);
  }
  const completed = new Set(), stack = [];
  function checkCycle(file) {
    const index = stack.indexOf(file);
    if (index >= 0) { errors.push(`dependency cycle: ${[...stack.slice(index), file].join(' -> ')}`); return; }
    if (completed.has(file)) return;
    stack.push(file);
    for (const dependency of graph.get(file) || []) checkCycle(dependency);
    stack.pop(); completed.add(file);
  }
  for (const file of graph.keys()) checkCycle(file);
  return [...new Set(errors)];
}

export async function auditProject(root = new URL('../', import.meta.url)) {
  const sources = {};
  async function collect(directory, prefix) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.isDirectory()) await collect(new URL(entry.name + '/', directory), prefix + entry.name + '/');
      else if (/\.m?js$/.test(entry.name)) sources[prefix + entry.name] = await readFile(new URL(entry.name, directory), 'utf8');
    }
  }
  await collect(new URL('src/', root), 'src/');
  await collect(new URL('bin/', root), 'bin/');
  return auditModules(sources);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = await auditProject();
  if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
  else console.log('Architecture checks passed: runtime ownership, pure domain boundaries, resolved imports and no cycles.');
}
