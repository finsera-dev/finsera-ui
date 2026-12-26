/*
 * v2 in de browser: axe (WCAG 2.1 A en AA) op elk beeld in licht en donker, op desktop en telefoon, plus gedrag, inklappen,
 * zoom, afdrukken, hoog contrast en het bewijs dat v2 de oude fs-onderdelen met rust laat. Vereist internet (Lucide van de CDN).
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const themas = ['light', 'dark'];
const schermen = { desktop: { width: 1440, height: 900 }, laptop: { width: 1100, height: 800 }, telefoon: { width: 375, height: 812 } };
const beelden = ['onderdelen', 'stuk', 'inloggen'];

async function naar(browser, beeld, { viewport = schermen.desktop, kleur = 'light', ...rest } = {}) {
  const context = await browser.newContext({ viewport, colorScheme: kleur, reducedMotion: 'reduce', ...rest });
  const page = await context.newPage();
  const meldingen = [];
  page.on('console', (m) => { if (m.type() === 'error') meldingen.push(m.text()); });
  page.on('pageerror', (e) => meldingen.push(e.message));
  await page.goto(`/v2/index.html#${beeld}`);
  await page.waitForSelector('svg.fk-icoon', { state: 'attached', timeout: 20_000 });
  await page.evaluate(() => document.fonts.ready);
  return { page, meldingen, klaar: () => context.close() };
}
async function axe(page, waar) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}\n   ${v.nodes.slice(0, 5).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join('\n   ')}`), waar).toEqual([]);
}
const zichtbaar = (page, css) => page.locator(css).filter({ visible: true });

for (const kleur of themas) {
  for (const [naam, viewport] of Object.entries(schermen)) {
    for (const beeld of beelden) {
      test(`v2 axe: ${beeld}, ${kleur}, ${naam}`, async ({ browser }) => {
        const { page, meldingen, klaar } = await naar(browser, beeld, { viewport, kleur });
        await axe(page, beeld);
        // Ook de ingeklapte kolommen, als hun knop er is.
        for (const kant of ['links', 'rechts']) {
          const knop = zichtbaar(page, `[data-fk-wissel=${kant}]`);
          if (await knop.count()) { await knop.click(); await axe(page, `${beeld}, ${kant} open`); }
        }
        expect(meldingen, 'console en CSP').toEqual([]);
        await klaar();
      });
    }
  }
  test(`v2 axe: vensters, menu's en melding, ${kleur}`, async ({ browser }) => {
    for (const viewport of [schermen.desktop, schermen.telefoon]) {
      const { page, klaar } = await naar(browser, 'vensters', { viewport, kleur });
      for (const knop of ['#open-klein', '#open-groot', '#open-bevestig']) {
        await page.click(knop);
        await expect(page.locator('dialog[open]')).toBeVisible();
        await axe(page, knop);
        await page.keyboard.press('Escape');
        await expect(page.locator('dialog[open]')).toHaveCount(0);
      }
      await page.click('#open-toast');
      await axe(page, 'toast');
      for (const knop of ['#knop-filter', '#knop-account-a']) { await page.click(knop); await axe(page, knop); await page.keyboard.press('Escape'); }
      await klaar();
    }
  });
  test(`v2 axe: contrast in elke app, ${kleur}`, async ({ browser }) => {
    for (const beeld of beelden) {
      const { page, klaar } = await naar(browser, beeld, { kleur });
      for (const app of ['kantoor', 'boekassistent', 'jaarrekening', 'finsera']) {
        await page.evaluate((a) => { document.documentElement.dataset.app = a; }, app);
        await axe(page, `${beeld} als ${app}`);
      }
      await klaar();
    }
  });
}

test('v2: de pagina schuift nooit opzij (telefoon, 200 en 400 % zoom)', async ({ browser }) => {
  test.setTimeout(90_000);
  for (const viewport of [{ width: 375, height: 812 }, { width: 375, height: 667 }, { width: 640, height: 400 }, { width: 720, height: 450 }, { width: 320, height: 256 }, { width: 812, height: 375 }]) {
    for (const beeld of beelden) {
      const { page, klaar } = await naar(browser, beeld, { viewport });
      const breed = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('.fk-boven, .fk-blad, .fk-links, .fk-midden, .fk-rechts, .fk-balk, .fk-paneel, .fk-toegang')]
        .filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => `${e.tagName}.${e.className} ${e.scrollWidth} > ${e.clientWidth}`));
      expect(breed, `${beeld} op ${viewport.width}x${viewport.height}`).toEqual([]);
      await klaar();
    }
  }
});

test('v2: de hoofdknop is op elk formaat bereikbaar', async ({ browser }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1000, height: 700 }, { width: 375, height: 667 }, { width: 640, height: 400 }]) {
    const { page, klaar } = await naar(browser, 'stuk', { viewport });
    await expect(page.getByRole('button', { name: /^Goedkeuren bij/ })).toBeInViewport({ ratio: 1 });
    await klaar();
  }
});

test('v2: kolommen klappen in onder 1280 en 1024 px; bij een stuk wijkt eerst de wachtrij', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen', { viewport: { width: 1280, height: 800 } });
  const links = page.locator('#links'); const rechts = page.locator('#rechts');
  await expect(links).toBeVisible(); await expect(rechts).toBeVisible();
  await expect(zichtbaar(page, '[data-fk-wissel]')).toHaveCount(0);
  await page.setViewportSize({ width: 1279, height: 800 });
  await expect(links).toBeVisible(); await expect(rechts).toBeHidden();
  await page.setViewportSize({ width: 1023, height: 800 });
  await expect(links).toBeHidden(); await expect(rechts).toBeHidden();
  await expect(zichtbaar(page, '[data-fk-wissel]')).toHaveCount(2);
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/v2/index.html#stuk');
  await expect(page.locator('#wachtrij')).toBeHidden(); await expect(page.locator('#boeking')).toBeVisible();
  await page.setViewportSize({ width: 599, height: 800 });
  const [blad, rail] = await Promise.all([page.locator('#schil-stuk .fk-blad').boundingBox(), page.locator('#schil-stuk .fk-rail').boundingBox()]);
  expect(rail.y).toBeGreaterThan(blad.y + blad.height - 1); // onderdelen onderaan, als tabs
  await klaar();
});

test('v2 schil: open, wissel en Esc met focus terug', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen', { viewport: { width: 1000, height: 800 } });
  const l = page.locator('#schil [data-fk-wissel=links]'); const r = page.locator('#schil [data-fk-wissel=rechts]');
  await l.click();
  await expect(page.locator('#links')).toBeFocused();
  await expect(l).toHaveAttribute('aria-expanded', 'true');
  await r.click();
  await expect(page.locator('#links')).toBeHidden(); await expect(page.locator('#rechts')).toBeVisible();
  await expect(l).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Escape');
  await expect(page.locator('#rechts')).toBeHidden(); await expect(r).toBeFocused();
  await klaar();
});

test('v2 dialoog: focus, sluiten en de vraag bij wijzigingen', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'vensters');
  const dlg = page.locator('#dlg-klein');
  const vraag = page.getByRole('alertdialog', { name: 'Wijzigingen weggooien?' });
  await page.focus('#open-klein'); await page.keyboard.press('Enter');
  await expect(dlg.getByLabel('Wat moet er gebeuren?')).toBeFocused();
  await page.keyboard.press('Escape');                       // niets gewijzigd: sluit meteen
  await expect(dlg).toBeHidden(); await expect(page.locator('#open-klein')).toBeFocused();

  await page.click('#open-klein');
  await dlg.locator('.fk-dialoog__titel').click(); await expect(dlg).toBeVisible();
  await page.mouse.click(5, 5); await expect(dlg).toBeHidden(); // klik ernaast sluit

  await page.click('#open-klein');
  await dlg.getByLabel('Wat moet er gebeuren?').fill('Bellen');
  for (const weg of [() => page.keyboard.press('Escape'), () => dlg.getByRole('button', { name: 'Annuleren' }).click(), () => page.mouse.click(5, 5)]) {
    await weg();
    await expect(vraag).toBeVisible();
    await expect(vraag.getByRole('button', { name: 'Verder bewerken' })).toBeFocused();
    await vraag.getByRole('button', { name: 'Verder bewerken' }).click();
    await expect(vraag).toHaveCount(0); await expect(dlg).toBeVisible();
  }
  await expect(dlg.getByLabel('Wat moet er gebeuren?')).toHaveValue('Bellen');
  await page.keyboard.press('Escape');
  await vraag.getByRole('button', { name: 'Wijzigingen weggooien' }).click();
  await expect(dlg).toBeHidden();

  await page.click('#open-klein');
  await dlg.getByRole('button', { name: /^Taak toevoegen bij/ }).click();
  await expect(dlg).toBeVisible();                            // verplicht veld is leeg
  await dlg.getByLabel('Wat moet er gebeuren?').fill('Bellen');
  await dlg.getByRole('button', { name: /^Taak toevoegen bij/ }).click();
  await expect(dlg).toBeHidden(); await expect(vraag).toHaveCount(0); // bewaren is geen weggooien
  await expect(page.locator('.fk-toast')).toContainText('Taak toegevoegd');
  await klaar();
});

test('v2 bevestig: noemt de klant, veilige keuze heeft de focus', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'vensters');
  const venster = page.getByRole('alertdialog', { name: 'Taak verwijderen?' });
  await page.click('#open-bevestig');
  await expect(venster).toContainText('KvK 00000001');
  await expect(venster.getByRole('button', { name: 'Annuleren' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.fk-toast')).toContainText('Niets verwijderd');
  await expect(venster).toHaveCount(0);
  await page.click('#open-bevestig');
  await venster.getByRole('button', { name: /^Taak verwijderen bij/ }).click();
  await expect(page.locator('.fk-toast')).toContainText('Taak verwijderd');
  await klaar();
});

test('v2 pop: past in beeld, meldt zijn stand en geeft de focus terug', async ({ browser }) => {
  for (const viewport of [schermen.desktop, schermen.telefoon]) {
    const { page, klaar } = await naar(browser, 'stuk', { viewport });
    const knop = zichtbaar(page, '#knop-account-b');
    await knop.focus(); await page.keyboard.press('Enter');
    await expect(knop).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#pop-account')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(page.locator('#pop-account')).toBeHidden();
    await expect(knop).toHaveAttribute('aria-expanded', 'false'); await expect(knop).toBeFocused();
    await klaar();
  }
});

test('v2 tabs: tabs.js werkt zonder aanpassing', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'tabs');
  await page.locator('#tb1').focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tb2')).toBeFocused();
  await expect(page.locator('#tp2')).toBeVisible(); await expect(page.locator('#tp1')).toBeHidden();
  await klaar();
});

test('v2 lettertype: zelf gehost en geladen', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen');
  const bron = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.includes('woff')));
  expect(bron.length).toBeGreaterThan(0);
  for (const b of bron) expect(new URL(b).origin).toBe(new URL(page.url()).origin);
  expect(await page.evaluate(() => [...document.fonts].some((f) => f.family.includes('Hanken Grotesk') && f.status === 'loaded'))).toBe(true);
  await klaar();
});

test('v2 afdrukken: licht, zonder schil, en de inhoud loopt door', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen', { kleur: 'dark' });
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  for (const deel of ['.fk-boven', '.fk-rail', '.fk-links', '.fk-balk']) await expect(page.locator(`#schil ${deel}`)).toBeHidden();
  const m = await page.locator('#inhoud').evaluate((e) => ({ over: getComputedStyle(e).overflow, kleur: getComputedStyle(e).color, hoog: e.getBoundingClientRect().height, inhoud: e.scrollHeight }));
  expect(m.over).toBe('visible');
  expect(m.hoog).toBeGreaterThan(m.inhoud - 2);
  expect(m.kleur.match(/\d+/g).slice(0, 3).every((n) => Number(n) < 90), `tekst is donker: ${m.kleur}`).toBe(true);
  await klaar();
});

test('v2 hoog contrast en minder beweging', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'tabel', { forcedColors: 'active' });
  const vlak = (css) => page.locator(css).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const selectie = await page.evaluate(() => { const e = document.createElement('i'); e.style.cssText = 'forced-color-adjust: none; background: Highlight'; document.body.append(e); const k = getComputedStyle(e).backgroundColor; e.remove(); return k; });
  for (const css of ['.fk-tabel tr[aria-current=true] > th', '.fk-tabel tr[aria-current=true] > td', '.fk-segment__item[aria-pressed=true]', '.fk-menu__item[aria-current]', '.fk-rail__item[aria-current] .fk-rail__teken']) expect(await vlak(css), css).toBe(selectie);
  const tekst = (css) => page.locator(css).first().evaluate((e) => getComputedStyle(e).color);
  for (const deel of ['.fk-rijknop', '.fk-tabel__sub']) expect(await tekst(`.fk-tabel tr[aria-current=true] ${deel}`), deel).toBe(await tekst('.fk-tabel tr[aria-current=true] > th'));
  expect(await page.locator('.fk-knop').first().evaluate((e) => getComputedStyle(e).transitionDuration)).toBe('0s');
  await klaar();
});

/* ---------- v2 naast de oude css ---------- */
const stijlen = (page) => page.evaluate(() => [...document.querySelectorAll('html, body, body *')].map((el) => {
  const uit = {};
  for (const deel of [null, '::before', '::after']) { const cs = getComputedStyle(el, deel); for (const p of cs) uit[`${deel ?? ''}${p}`] = cs.getPropertyValue(p); }
  return [`${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}`, uit];
}));
function verschil(voor, na) {
  expect(na.length).toBe(voor.length);
  const uit = [];
  voor.forEach(([naam, a], i) => { for (const p of Object.keys(a)) if (a[p] !== na[i][1][p]) uit.push(`${naam} ${p}: ${a[p]} -> ${na[i][1][p]}`); });
  return uit.slice(0, 20);
}
for (const kleur of themas) {
  for (const naam of ['desktop', 'telefoon']) {
    test(`v2 naast v1: geen oud onderdeel verandert, ${kleur}, ${naam}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: schermen[naam], colorScheme: kleur, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.goto('/index.html');
      await page.waitForSelector('#lijn svg', { timeout: 20_000 }); await page.waitForSelector('#staaf svg');
      await page.waitForSelector('#dossiers table'); await page.waitForSelector('.fs-nav svg');
      await page.click('#dialoog-open'); await page.waitForSelector('dialog[open]');
      await page.waitForTimeout(800);
      const voor = await stijlen(page);
      expect(verschil(voor, await stijlen(page)), 'de meting zelf is stabiel').toEqual([]);
      await page.evaluate(async () => {
        for (const f of ['tokens', 'components']) await new Promise((ok, mis) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `/v2/${f}.css`; l.onload = ok; l.onerror = mis; document.head.append(l); });
      });
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fk-schil').trim()), 'v2 is echt geladen').not.toBe('');
      expect(verschil(voor, await stijlen(page))).toEqual([]);
      await context.close();
    });
  }
}
test('v1 naast v2: geen nieuw onderdeel verandert als de oude css ervoor staat', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen');
  const voor = await stijlen(page);
  await page.evaluate(async () => {
    for (const f of ['components', 'tokens']) await new Promise((ok, mis) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `/${f}.css`; l.onload = ok; l.onerror = mis; document.head.prepend(l); });
  });
  // De oude css zet zelf een overgang op <html> (voor zijn zijpaneel); dat raakt geen onderdeel.
  expect(verschil(voor.slice(1), (await stijlen(page)).slice(1))).toEqual([]);
  await klaar();
});
test('v2: oude opmaak in een div.fs-basis binnen de nieuwe schil ziet eruit als voorheen', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen');
  const uit = await page.evaluate(async () => {
    const laad = (doc, pad, hoe) => new Promise((ok, mis) => { const l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = pad; l.onload = ok; l.onerror = mis; doc.head[hoe](l); });
    for (const f of ['components', 'tokens']) await laad(document, `/${f}.css`, 'prepend');
    const maak = (naam, klasse, tekst, ...kinderen) => { const e = document.createElement(naam); if (klasse) e.className = klasse; if (tekst) e.textContent = tekst; e.append(...kinderen); return e; };
    const bouw = (ouder) => {
      const eiland = maak('div', 'fs-basis', '',
        maak('div', 'fs-kaart', '', maak('div', 'fs-kaart__kop', '', maak('h2', 'fs-kaart__titel', 'Oud')), maak('p', '', 'Tekst'), maak('ul', '', '', maak('li', '', 'Punt')), maak('button', 'fs-knop', 'Openen')),
        maak('table', 'fs-tabel', '', maak('tbody', '', '', maak('tr', '', '', maak('th', '', 'Kop'), maak('td', 'fs-getal', '1.234,56')))),
        maak('label', 'fs-veld', 'Naam', maak('input', 'fs-invoer')));
      const doos = maak('div'); doos.style.width = '500px'; doos.append(eiland); ouder.append(doos);
      return [...eiland.querySelectorAll('*')];
    };
    const kader = document.createElement('iframe'); // dezelfde opmaak in een pagina zonder v2
    kader.srcdoc = '<!doctype html><html lang="nl"><head></head><body></body></html>'; kader.style.width = '900px';
    await new Promise((ok) => { kader.onload = ok; document.body.append(kader); });
    for (const f of ['tokens', 'components']) await laad(kader.contentDocument, `/${f}.css`, 'append');
    const lees = (els) => els.map((e) => { const c = e.ownerDocument.defaultView.getComputedStyle(e); return Object.fromEntries([...c].map((p) => [p, c.getPropertyValue(p)])); });
    const erft = ['-webkit-locale', 'text-size-adjust', 'color-scheme']; // van de pagina, zonder zichtbaar verschil
    const [nieuw, los] = [lees(bouw(document.querySelector('.fk-inhoud'))), lees(bouw(kader.contentDocument.body))];
    return nieuw.flatMap((a, i) => Object.keys(a).filter((p) => !p.startsWith('--') && !erft.includes(p) && a[p] !== los[i][p]).map((p) => `${i} ${p}: ${los[i][p]} -> ${a[p]}`));
  });
  expect(uit).toEqual([]);
  await klaar();
});
