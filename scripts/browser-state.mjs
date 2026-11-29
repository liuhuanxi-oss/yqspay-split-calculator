import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const base = process.env.TEST_URL || 'http://127.0.0.1:4319';
const config = total => ({ total, fee: { rate: '0', fixed: '0', mode: 'before' }, participants: [{ id: 'store', name: '门店', kind: 'remainder', value: '' }] });
const file = (name, total = '2000.00') => ({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(config(total))) });
const errors = [];
async function open() {
  const page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const pending = new Map(), original = File.prototype.text;
    File.prototype.text = async function () {
      const text = await original.call(this);
      if (!this.name.startsWith('slow-')) return text;
      return new Promise((resolve, reject) => pending.set(this.name, { resolve: () => resolve(text), reject }));
    };
    globalThis.probe = {
      pending,
      finish(name, fail = false) {
        const read = pending.get(name); pending.delete(name);
        if (fail) read.reject(new Error('controlled read failure')); else read.resolve();
      }
    };
  });
  await page.goto(base);
  return page;
}
const flush = page => page.evaluate(() => new Promise(requestAnimationFrame));
try {
  for (const fail of [false, true]) {
    const page = await open();
    await page.locator('#import').setInputFiles(file('slow-old.json'));
    await page.waitForFunction(() => probe.pending.has('slow-old.json'));
    await page.locator('#import').setInputFiles(file('slow-new.json', '3000.00'));
    await page.waitForFunction(() => probe.pending.has('slow-new.json'));
    const message = await page.locator('#message').textContent();
    await page.evaluate(fail => probe.finish('slow-old.json', fail), fail); await flush(page);
    assert.equal(await page.locator('#total').inputValue(), '1000.00');
    assert.equal(await page.locator('#message').textContent(), message);
    assert.equal(await page.locator('#import').evaluate(input => input.files[0]?.name), 'slow-new.json', 'an obsolete read must not clear the newer file selection');
    await page.evaluate(() => probe.finish('slow-new.json'));
    await page.getByRole('status').filter({ hasText: '试算完成' }).waitFor();
    assert.equal(await page.locator('#total').inputValue(), '3000.00');
    assert.equal(await page.locator('#import').inputValue(), '');
    assert.equal(await page.locator('#export-json').isDisabled(), false);
    await page.close();
  }
  for (const action of ['edit', 'preset']) {
    const page = await open();
    await page.locator('#import').setInputFiles(file('slow-cancelled.json'));
    await page.waitForFunction(() => probe.pending.has('slow-cancelled.json'));
    if (action === 'edit') await page.locator('#total').fill('99.00');
    else { await page.locator('#preset').selectOption('rounding'); await page.locator('#demo').click(); }
    const total = await page.locator('#total').inputValue();
    const message = await page.locator('#message').textContent();
    await page.evaluate(() => probe.finish('slow-cancelled.json')); await flush(page);
    assert.equal(await page.locator('#total').inputValue(), total);
    assert.equal(await page.locator('#message').textContent(), message);
    await page.close();
  }
  {
    const page = await open();
    await page.locator('#calculate').click();
    const rows = await page.locator('#rows').innerText();
    await page.locator('#import').setInputFiles(file('slow-failed.json'));
    await page.waitForFunction(() => probe.pending.has('slow-failed.json'));
    await page.evaluate(() => probe.finish('slow-failed.json', true));
    await page.getByRole('status').filter({ hasText: '导入失败，原规则保留' }).waitFor();
    assert.equal(await page.locator('#total').inputValue(), '1000.00');
    assert.equal(await page.locator('#rows').innerText(), rows);
    assert.equal(await page.locator('#export-json').isDisabled(), false);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('State checks passed: obsolete import success/failure preserves newer selection; newest import wins and resets its own input; edits/presets cancel pending import; active read failures preserve existing result.');
} finally { await browser.close(); }
