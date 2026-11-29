import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { access, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const npmCli = [process.env.npm_execpath, join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'), resolve(dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js')].find(path => path && existsSync(path));
const env = { ...process.env, NODE_PATH: '', npm_config_audit: 'false', npm_config_fund: 'false' };
function run(args, cwd) {
  const child = spawnSync(process.execPath, args, { cwd, env, encoding: 'utf8', timeout: 30000 });
  assert.equal(child.status, 0, child.error?.message || child.stderr || child.stdout);
  return child.stdout;
}

test('packed consumer imports and CLI run offline without development dependencies', { timeout: 90000 }, async () => {
  assert.ok(npmCli, 'npm is required; run this suite with npm test');
  const temp = await mkdtemp(join(tmpdir(), 'yqspay-split-calculator-consumer-'));
  try {
    const archives = join(temp, 'archives'), consumer = join(temp, 'consumer');
    await mkdir(archives); await mkdir(consumer);
    await writeFile(join(consumer, 'package.json'), '{"name":"isolated-consumer","private":true,"type":"module"}\n');
    const [pack] = JSON.parse(run([npmCli, 'pack', '--ignore-scripts', '--json', '--pack-destination', archives], root));
    assert.deepEqual(pack.files.map(file => file.path).sort(), [
      'LICENSE', 'README.en.md', 'README.md', 'bin/split.mjs', 'examples/platform.json', 'package.json', 'src/core.js'
    ].sort());
    run([npmCli, 'install', '--offline', '--omit=dev', '--ignore-scripts', '--no-package-lock', join(archives, pack.filename)], consumer);
    assert.deepEqual((await readdir(join(consumer, 'node_modules'))).filter(name => !name.startsWith('.')), ['yqspay-split-calculator']);
    await access(join(consumer, 'node_modules/.bin/yqspay-split' + (process.platform === 'win32' ? '.cmd' : '')));
    const script = `
      import assert from 'node:assert/strict';
      import { readFileSync } from 'node:fs';
      import { calculate, exportCSV, formatMoney, toCents, splitRules } from 'yqspay-split-calculator';
      const config = JSON.parse(readFileSync('node_modules/yqspay-split-calculator/examples/platform.json', 'utf8'));
      const result = calculate(config);
      assert.equal(result.feeCents, 380); assert.equal(result.rows[0].netCents, 4981);
      assert.deepEqual(calculate(result.config), result);
      assert.match(exportCSV(result), /预计净额/); assert.equal(formatMoney(toCents('0.01')), '0.01');
      assert.equal(splitRules.maxParticipants, 50);
    `;
    run(['--input-type=module', '-e', script], consumer);
    const installed = join(consumer, 'node_modules/yqspay-split-calculator');
    // npm exec invokes the installed command shim on Windows and POSIX; no internal script shortcut.
    const command = args => run([npmCli, 'exec', '--offline', '--yes=false', '--', 'yqspay-split', ...args], consumer);
    assert.match(command(['--help']), /--input/);
    const args = ['--input', join(installed, 'examples/platform.json')];
    const result = JSON.parse(command(args)); assert.equal(result.feeCents, 380);
    assert.match(command([...args, '--csv']), /预计净额/);
    const output = join(consumer, 'result.json'); command([...args, '--out', output]);
    assert.deepEqual(JSON.parse(await readFile(output, 'utf8')), result);
  } finally { await rm(temp, { recursive: true, force: true }); }
});
