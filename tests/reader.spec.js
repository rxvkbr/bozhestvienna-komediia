// Окрема читалка: мапа, кожна сцена з вертепом, «Далі буде», RSS і те, що книга та сама, що в застосунку.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { readBook, checkBook } = require('../tools/book.js');
const { build } = require('../tools/rss.js');

const ROOT = path.join(__dirname, '..');
const BOOK = checkBook(readBook(fs.readFileSync(path.join(ROOT, 'book.json'), 'utf8')));
const norm = s => s.replace(/\s+/g, ' ').trim();
function watch(page) { const errs = []; page.on('pageerror', e => errs.push(String(e))); return errs; }

test('home: a map point for every scene, branches, «Далі буде», follow panel', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/');
  let n = 0; BOOK.branches.forEach(b => { n += b.chapters.length; });
  await expect(page.locator('#mapa a[data-ch]')).toHaveCount(n);
  await expect(page.locator('.branches .br')).toHaveCount(BOOK.branches.length);
  if (!BOOK.krapka) await expect(page.locator('#mapa .tbc-sign')).toHaveCount(1);
  await page.locator('#follow').click();
  await expect(page.locator('#fpanel')).toBeVisible();
  await expect(page.locator('#fpanel .rss')).toContainText('komediia.xml');
  expect(errs).toEqual([]);
});

for (const b of BOOK.branches) for (const c of b.chapters) {
  test(`scene ${b.id}/${c.id}: text, вертеп and a figure that speaks`, async ({ page }) => {
    const errs = watch(page);
    await page.goto(`/#${b.id}/${c.id}`);
    await expect(page.locator('article.chap h1')).toHaveText(c.title);
    await expect(page.locator('#vertep svg')).toHaveCount(1);
    const res = await page.evaluate(([bid, cid]) => fetch('book.json').then(r => r.json()).then(B => {
      const br = B.branches.find(x => x.id === bid), ch = br.chapters.find(x => x.id === cid);
      const sc = VV_VERTEP.scene(B, br, ch);
      return { text: VV_VERTEP.plain(ch.html), lines: [].concat.apply([], sc.items.map(it => it.lines)) };
    }), [b.id, c.id]);
    for (const l of res.lines) expect(norm(res.text)).toContain(norm(l));
    await page.locator('#vertep .fig').first().click();
    await expect(page.locator('#vertep .say q')).not.toBeEmpty();
    expect(errs).toEqual([]);
  });
}

test('progress survives a reload, A+ changes the font', async ({ page }) => {
  const b = BOOK.branches[0], c = b.chapters[0];
  await page.goto(`/#${b.id}/${c.id}`);
  await page.locator('#fsp').click();
  await page.goto('/');
  await expect(page.locator('.cont .cta')).toContainText(b.title);
  const fs = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fs').trim());
  expect(fs).toBe('20px');
});

test('komediia.xml is up to date and links into this reader', () => {
  const now = fs.readFileSync(path.join(ROOT, 'komediia.xml'), 'utf8');
  expect(now).toBe(build(BOOK));
});
