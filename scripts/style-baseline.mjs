import { chromium } from 'playwright';
import postcss from 'postcss';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

// Compare styles on the same DOM/session: only the stylesheet changes.
const base = process.argv.find(arg => arg.startsWith('--base='))?.slice(7) || '8c1cd51';
const original = ['style.css', 'split.css'].map(name => execFileSync('git', ['show', `${base}:src/${name}`], { encoding: 'utf8' })).join(String.fromCharCode(10));
const canonical = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
const properties = new Set();
for (const css of [original, canonical]) postcss.parse(css).walkDecls(decl => properties.add(decl.prop));
const propertyList = [...properties].sort(), results = [];
await mkdir(new URL('../artifacts/', import.meta.url), { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
try {
  for (const width of [390, 760, 1050, 1150, 1440, 1600, 1900]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, deviceScaleFactor: 1 });
    await page.route('**/__style_probe__/*.css', route => route.fulfill({ body: route.request().url().includes('original.css') ? original : canonical, contentType: 'text/css; charset=utf-8', headers: { 'Cache-Control': 'no-store' } }));
    await page.goto(process.env.TEST_URL || 'http://127.0.0.1:4341');
    async function activate(kind) {
      await page.mouse.move(width - 1, 1);
      await page.evaluate(async kind => {
        const old = [...document.querySelectorAll('link[rel=stylesheet]')];
        const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/__style_probe__/' + kind + '.css';
        await new Promise((resolve, reject) => { link.onload = resolve; link.onerror = () => reject(new Error('style probe load failed')); document.head.append(link); });
        for (const element of old) element.remove();
        window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, kind);
    }
    async function snapshot() {
      const nodes = await page.evaluate(props => [...document.querySelectorAll('body, body *')].map(element => {
        const style = getComputedStyle(element), rect = element.getBoundingClientRect();
        return { tag: element.tagName, id: element.id, class: element.getAttribute('class') || '', rect: [rect.x, rect.y, rect.width, rect.height],
          css: Object.fromEntries(props.map(prop => [prop, style.getPropertyValue(prop)])),
          fileButton: element.matches('input[type=file]') ? Object.fromEntries(props.map(prop => [prop, getComputedStyle(element, '::file-selector-button').getPropertyValue(prop)])) : null };
      }), propertyList);
      // Match Playwright's visual assertion principle: require consecutive identical
      // captures before comparing different styles. No pixel tolerance is introduced.
      let image, hash, previousHash, stable = false;
      for (let attempt = 0; attempt < 5; attempt++) {
        image = await page.screenshot({ fullPage: true, caret: 'hide', animations: 'disabled' });
        hash = createHash('sha256').update(image).digest('hex');
        if (hash === previousHash) { stable = true; break; }
        previousHash = hash;
      }
      assert.ok(stable, 'screenshot rasterization did not reach two identical consecutive captures');
      return { nodes, image, hash };
    }
    async function capture(state) {
      const key = width + ':' + state;
      await activate('original'); const expected = await snapshot();
      await activate('canonical'); const actual = await snapshot();
      assert.equal(actual.nodes.length, expected.nodes.length, key + ': DOM size');
      for (let i = 0; i < actual.nodes.length; i++) {
        for (const name of ['tag', 'id', 'class', 'rect', 'css', 'fileButton']) {
          if (JSON.stringify(actual.nodes[i][name]) !== JSON.stringify(expected.nodes[i][name])) {
            const fields = name === 'css' || name === 'fileButton' ? propertyList.filter(prop => actual.nodes[i][name]?.[prop] !== expected.nodes[i][name]?.[prop]) : [name];
            throw new Error(`${key}: element ${i} ${actual.nodes[i].tag}#${actual.nodes[i].id} differs in ${fields.join(', ')}`);
          }
        }
      }
      if (actual.hash !== expected.hash) {
        await activate('original'); const control = await snapshot();
        for (const [kind, image] of [['original', expected.image], ['canonical', actual.image], ['control', control.image]]) await writeFile(new URL(`../artifacts/style-difference-${width}-${state}-${kind}.png`, import.meta.url), image);
        throw new Error(`${key}: screenshot mismatch; original/control stable=${expected.hash === control.hash}; diagnostic images saved`);
      }
      if ([390, 1440].includes(width) && state === 'calculated') {
        for (const [kind, image] of [['before', expected.image], ['after', actual.image]]) await writeFile(new URL(`../artifacts/style-${kind}-${width}.png`, import.meta.url), image);
      }
      results.push({ key, hash: actual.hash });
    }
    await capture('empty');
    await page.locator('#calculate').click(); await capture('calculated');
    await page.locator('#fee-mode').selectOption('participant'); await page.locator('#calculate').click(); await capture('payer-error');
    await page.locator('#fee-payer').selectOption('platform'); await page.locator('#calculate').click(); await capture('payer-result');
    await page.locator('#fee-mode').selectOption('proportional'); await page.locator('#calculate').click(); await capture('proportional');
    for (const preset of ['fixed', 'rounding']) { await page.locator('#preset').selectOption(preset); await page.locator('#demo').click(); await capture(preset); }
    await page.locator('#add').click(); await capture('extra-party');
    await page.close();
  }
  await writeFile(new URL('../artifacts/style-equivalence.json', import.meta.url), JSON.stringify({ base, propertyList, results }, null, 2));
  console.log(`Verified ${results.length} controlled style comparisons: every computed property, element geometry and screenshot pixel matches Git baseline ${base}.`);
} finally { await browser.close(); }
