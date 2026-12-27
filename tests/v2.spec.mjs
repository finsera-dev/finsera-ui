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

/* ---------- Bovenbalk: zoeken, assistent en bel ---------- */
const apps = ['kantoor', 'boekassistent', 'jaarrekening', 'finsera'];
for (const kleur of themas) {
  for (const naam of ['desktop', 'telefoon']) {
    test(`v2 bovenbalk axe: elke toestand in elke app, ${kleur}, ${naam}`, async ({ browser }) => {
      test.setTimeout(180_000);
      const { page, meldingen, klaar } = await naar(browser, 'bovenbalk', { viewport: schermen[naam], kleur });
      for (const app of apps) {
        await page.evaluate((a) => { document.documentElement.dataset.app = a; }, app);
        for (const knop of await page.locator('#bovenbalk [data-zoek]').all()) {
          await knop.click();
          await axe(page, `zoeken ${await knop.textContent()}, ${app}`);
          if (await page.locator('.fk-zoekregel').count()) { await page.keyboard.press('ArrowDown'); await axe(page, `actieve regel, ${app}`); }
          await page.keyboard.press('Escape');
        }
        for (const css of ['#knop-bel-a', '#bel-leeg', '#bel-laden', '#bel-fout']) { await page.click(css); await axe(page, `${css}, ${app}`); await page.keyboard.press('Escape'); }
        await page.locator('#assistent-uit button').focus();
        await expect(page.locator('#assistent-reden')).toBeVisible();
        await axe(page, `assistent uit, ${app}`);
        await page.keyboard.press('Control+j');
        const assistent = page.locator(naam === 'desktop' ? '#kolom-assistent-kantoor' : '#dlg-assistent-kantoor');
        await expect(assistent).toBeVisible();
        for (const b of await assistent.locator('.fk-vraag__knop').all()) if (await b.getAttribute('aria-expanded') === 'false') await b.click();
        await axe(page, `assistent, ${app}`);
        await page.keyboard.press('Escape');
      }
      expect(meldingen, 'console en CSP').toEqual([]);
      await klaar();
    });
  }
}

test('v2 zoeken: toetsen, actieve regel, voorlezen en focus terug', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen');
  const knop = page.locator('#schil .fk-zoek'); const veld = page.locator('#zoekveld'); const venster = page.locator('#dlg-zoek');
  const actief = page.locator('.fk-zoekregel[aria-selected=true]');
  await expect(knop).toHaveAccessibleName('Zoek klant of pagina');
  await page.keyboard.press('Control+k');
  await expect(veld).toBeFocused(); await expect(actief).toHaveCount(0);
  await veld.pressSequentially('demo');                        // twee klanten: nog niets gekozen
  await expect(page.locator('.fk-zoekregel')).toHaveCount(2); await expect(actief).toHaveCount(0);
  await expect(page.locator('#zoek-zeg')).toHaveText('2 gevonden');
  await page.keyboard.press('Enter'); await expect(venster).toBeVisible();
  await expect(actief).toContainText('Demo Bedrijf A');
  await page.keyboard.press('ArrowDown'); await expect(actief).toContainText('Demo Bedrijf B'); await expect(actief).toHaveCount(1);
  expect(await veld.getAttribute('aria-activedescendant')).toBe(await actief.getAttribute('id'));
  await expect(veld).toBeFocused();
  await veld.fill('zzz');
  await expect(page.locator('.fk-zoekmelding')).toHaveText('Niets gevonden.');
  await expect(veld).toHaveAttribute('aria-expanded', 'false'); await expect(veld).not.toHaveAttribute('aria-activedescendant');
  await page.keyboard.press('Escape');
  await expect(venster).toBeHidden(); await expect(knop).toBeFocused(); await expect(veld).toHaveValue('');
  await knop.click(); await veld.fill('lunch');
  await expect(actief).toHaveCount(1); await page.keyboard.press('Enter');
  await expect(venster).toBeHidden(); await expect(page).toHaveURL(/#stuk$/);
  await expect(page.locator('#schil-stuk')).toBeVisible();
  // Bij een klant: alleen deze klant, met de vaste regel.
  await page.keyboard.press('Control+k');
  await expect(venster).toContainText('Je zoekt alleen bij deze klant.');
  await veld.fill('Demo Bedrijf B'); await expect(page.locator('.fk-zoekregel')).toHaveCount(0);
  await expect(page.locator('.fk-zoekmelding')).toHaveText('Niets gevonden bij Demo Bedrijf A B.V.');
  await page.evaluate(() => { location.hash = '#onderdelen'; });   // weg bij de klant: venster dicht en leeg
  await expect(venster).toBeHidden(); await expect(veld).toHaveValue(''); await expect(page.locator('.fk-zoekregel')).toHaveCount(0);
  await klaar();
});

test('v2 zoeken: past op 320 px, ook in een breder lettertype', async ({ browser }) => {
  // Een ander systeem meet het invoerveld breder; het venster mag daar niet van meegroeien.
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, bypassCSP: true }); const page = await context.newPage();
  await page.goto('/v2/index.html');
  await page.addStyleTag({ content: '* { font-family: "Courier New", monospace !important; }' });
  await page.evaluate(() => document.querySelector('#dlg-zoek').showModal());
  const maat = await page.locator('#dlg-zoek').evaluate((d) => ({ inhoud: d.scrollWidth, venster: d.clientWidth }));
  expect(maat.venster).toBeGreaterThan(200); expect(maat.inhoud).toBeLessThanOrEqual(maat.venster);
  await context.close();
});

test('v2 zoeken: een fout is iets anders dan niets gevonden', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'bovenbalk');
  await page.click('#bovenbalk [data-stand=fout]');
  await expect(page.locator('#dlg-zoek').getByRole('alert')).toContainText('niet gelukt');
  await expect(page.locator('.fk-zoekmelding')).toHaveCount(0);
  await page.locator('#dlg-zoek').getByRole('button', { name: 'Opnieuw proberen' }).click();
  await expect(page.locator('.fk-zoekregel').first()).toBeVisible();
  await klaar();
});

test('v2 assistent: lade onder 1280 px, toets, focus terug en niet over een ander venster', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen', { viewport: { width: 1279, height: 800 } });
  const lade = page.locator('#dlg-assistent-kantoor'); const knop = page.locator('#schil .fk-boven .fk-assistent__knop');
  await expect(knop).toHaveAttribute('aria-haspopup', 'dialog'); await expect(knop).not.toHaveAttribute('aria-expanded');
  await page.keyboard.press('Control+j');
  await expect(lade).toBeVisible(); await expect(page.locator('#kolom-assistent-kantoor')).toBeHidden(); await expect(page.locator('#assistent-kantoor-t')).toBeFocused();
  const v = lade.getByRole('button', { name: 'Wat is te laat?' });
  await v.click(); await expect(v).toHaveAttribute('aria-expanded', 'true'); await expect(lade.getByRole('status')).toHaveText('Niets is te laat.');
  await page.keyboard.press('Control+k'); await expect(page.locator('#dlg-zoek')).toBeHidden();
  await page.keyboard.press('Control+j'); await expect(lade).toBeHidden(); await expect(knop).toBeFocused();
  await page.click('#open-klein'); await page.keyboard.press('Control+j'); await page.keyboard.press('Control+k');
  await expect(page.locator('dialog[open]')).toHaveCount(1); await expect(page.locator('#dlg-klein')).toBeVisible();
  await klaar();
  const tel = await naar(browser, 'stuk', { viewport: schermen.telefoon });
  await tel.page.locator('#schil-stuk .fk-assistent__knop').click();
  const vak = await tel.page.locator('#dlg-assistent-klant').boundingBox();
  expect([vak.x, vak.y, vak.width, vak.height]).toEqual([0, 0, 375, 812]);
  await tel.klaar();
  const smal = await naar(browser, 'stuk', { viewport: { width: 320, height: 700 } });
  await expect(smal.page.locator('#schil-stuk .fk-assistent')).toBeHidden();
  await smal.page.click('#knop-account-b');
  await smal.page.locator('#pop-account').getByRole('button', { name: 'Assistent' }).click();
  await expect(smal.page.locator('#dlg-assistent-klant')).toBeVisible();
  await smal.page.keyboard.press('Escape'); await expect(smal.page.locator('#knop-account-b')).toBeFocused();
  await smal.klaar();
});

test('v2 assistent: kolom vanaf 1280 px, niet modaal, met toetsen en focus', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen');
  const kolom = page.getByRole('complementary', { name: 'Assistent' }); const knop = page.locator('#schil .fk-boven .fk-assistent__knop'); const kop = page.locator('#assistent-kantoor-t');
  await expect(knop).toHaveAttribute('aria-expanded', 'false'); await expect(knop).not.toHaveAttribute('aria-haspopup');
  for (const weg of ['Control+j', 'Escape', 'knop', 'kruis']) {
    await knop.click();
    await expect(kolom).toBeVisible(); await expect(kop).toBeFocused(); await expect(knop).toHaveAttribute('aria-expanded', 'true'); await expect(page.locator('dialog[open]')).toHaveCount(0);
    if (weg === 'knop') await knop.click(); else if (weg === 'kruis') await kolom.getByRole('button', { name: 'Assistent sluiten' }).click(); else await page.keyboard.press(weg);
    await expect(kolom, weg).toBeHidden(); await expect(knop, weg).toBeFocused(); await expect(knop).toHaveAttribute('aria-expanded', 'false');
  }
  await knop.click();
  // De pagina en de bovenbalk blijven bruikbaar: zoeken mag erbij, en Esc daar laat de kolom staan.
  await page.keyboard.press('Control+k'); await expect(page.locator('#dlg-zoek')).toBeVisible(); await page.keyboard.press('Escape'); await expect(kolom).toBeVisible();
  await page.locator('#knop-filter').click(); await page.keyboard.press('Escape'); await expect(kolom).toBeVisible();
  // Een ander beeld is een andere klant.
  await page.evaluate(() => { location.hash = '#stuk'; });
  await expect(page.locator('.fk-assistentkolom:visible')).toHaveCount(0);
  await klaar();
});

test('v2 assistentkolom: op de plek van de rechterkolom, zonder iets te bedekken', async ({ browser }) => {
  test.setTimeout(90_000);
  const vak = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; });
  for (const [beeld, schil] of [['onderdelen', '#schil'], ['stuk', '#schil-stuk']]) {
    const { page, klaar } = await naar(browser, beeld);
    const s = page.locator(schil); const kolom = s.locator('> .fk-assistentkolom'); const rechts = s.locator('.fk-rechts');
    for (const width of [1280, 1440, 1720]) {
      for (const soort of ['', 'fk-schil--geen-rechts', 'fk-schil--geen-links', 'fk-schil--geen-rechts fk-schil--geen-links']) {
        if (beeld === 'stuk' && soort.includes('geen-rechts')) continue;
        await page.setViewportSize({ width, height: 900 });
        const heeft = !soort.includes('geen-rechts');
        // De inhoud van de klasse volgt de app: zonder kolom staat het element er niet.
        await s.evaluate((e, k) => {
          e.classList.remove('fk-schil--geen-rechts', 'fk-schil--geen-links'); if (k) e.classList.add(...k.split(' '));
          e.querySelector('.fk-rechts').hidden = k.includes('geen-rechts'); e.querySelector('.fk-links').hidden = k.includes('geen-links');
        }, soort);
        const waar = `${beeld} ${width} ${soort}`;
        const voor = heeft ? await vak(rechts) : null; const middenVoor = await vak(s.locator('.fk-midden'));
        await page.keyboard.press('Control+j'); await expect(kolom).toBeVisible();
        const k = await vak(kolom); const blad = await vak(s.locator('.fk-blad')); const midden = await vak(s.locator('.fk-midden'));
        expect([Math.round(k.r - blad.r), Math.round(k.b - blad.b)], waar).toEqual([0, 0]);
        expect(k.t, waar).toBeGreaterThanOrEqual((await vak(s.locator('.fk-boven'))).b - 0.5); expect(k.b, waar).toBeLessThanOrEqual((await vak(s.locator('.fk-balk'))).t + 0.5);
        expect(midden.r, waar).toBeLessThanOrEqual(k.l + 0.5); expect(midden.w, waar).toBeGreaterThan(400);
        if (voor) { expect([k.l, k.w].map(Math.round), waar).toEqual([voor.l, voor.w].map(Math.round)); expect(Math.round(midden.w), waar).toBe(Math.round(middenVoor.w)); } else expect(midden.w, waar).toBeLessThan(middenVoor.w);
        if (beeld === 'stuk') {
          await expect(s.locator('.fk-rechts__vast'), waar).toBeVisible(); await expect(s.locator('#stuk-tabs'), waar).toBeHidden();
          expect((await vak(rechts)).b, waar).toBeLessThanOrEqual(k.t + 0.5);
        } else if (heeft) await expect(rechts, waar).toBeHidden();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), waar).toBeLessThanOrEqual(0);
        await page.keyboard.press('Control+j'); await expect(kolom).toBeHidden();
        if (heeft) await expect(rechts, waar).toBeVisible();
      }
    }
    await klaar();
  }
});

test('v2 assistentkolom: een klik op gewone tekst houdt de focus erin, en Esc sluit dan alleen de kolom', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen');
  const kolom = page.locator('#kolom-assistent-kantoor');
  for (const doel of ['p', '.fk-dialoog__kop', '.fk-dialoog__lijf']) {
    await page.keyboard.press('Control+j'); await expect(kolom).toBeVisible();
    const el = kolom.locator(doel).first(); const maat = await el.boundingBox();
    // Onderin het lijf is er alleen leeg vlak.
    await el.click({ position: { x: 90, y: doel === '.fk-dialoog__lijf' ? maat.height - 6 : maat.height / 2 } });
    expect(await page.evaluate(() => document.activeElement.closest('.fk-assistentkolom') !== null), doel).toBe(true);
    expect(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), doel).toBe('none');
    await page.keyboard.press('Escape'); await expect(kolom, doel).toBeHidden();
  }
  await klaar();
});

test('v2 assistentkolom: de knop van de rechterkolom brengt die terug; fk-rechts--blijft hoeft dat niet', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen');
  const knop = page.locator('#schil .fk-wissel-rechts');
  await expect(knop).toBeHidden();
  await page.keyboard.press('Control+j');
  await knop.click();
  await expect(page.locator('.fk-assistentkolom:visible')).toHaveCount(0);
  await expect(page.locator('#rechts')).toBeVisible(); await expect(page.locator('#rechts')).toBeFocused(); await expect(knop).toBeHidden();
  // Een gewone rechterkolom met fk-rechts--blijft houdt de bovenste helft.
  await page.locator('#rechts').evaluate((e) => e.classList.add('fk-rechts--blijft'));
  await page.locator('#knop-bel-a').click(); await expect(page.locator('#pop-bel-a')).toBeVisible();
  await page.keyboard.press('Control+j');
  await expect(page.locator('#pop-bel-a')).toBeHidden(); await expect(page.locator('#assistent-kantoor-t')).toBeFocused();
  await expect(knop).toBeHidden();
  const [r, k] = await Promise.all(['#rechts', '#kolom-assistent-kantoor'].map((s) => page.locator(s).boundingBox()));
  expect(r.height).toBeGreaterThan(300); expect(Math.abs(r.y + r.height - k.y)).toBeLessThanOrEqual(1); expect(r.width).toBe(k.width);
  await klaar();
  // Te laag voor allebei: bij een stuk dan de lade.
  const laag = await naar(browser, 'stuk', { viewport: { width: 1280, height: 640 } });
  await laag.page.keyboard.press('Control+j');
  await expect(laag.page.locator('#dlg-assistent-klant')).toBeVisible(); await expect(laag.page.locator('.fk-assistentkolom:visible')).toHaveCount(0);
  await laag.klaar();
});

test('v2 assistent: over de grens van 1280 px één vorm, met dezelfde vragen open', async ({ browser }) => {
  const { page, klaar } = await naar(browser, 'onderdelen');
  const zichtbaarNu = () => page.locator('.fk-assistentkolom:visible, dialog[open]').evaluateAll((l) => l.map((e) => e.id));
  await page.keyboard.press('Control+j');
  await page.locator('#kolom-assistent-kantoor').getByRole('button', { name: 'Wat is te laat?' }).click();
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect.poll(zichtbaarNu).toEqual(['dlg-assistent-kantoor']);
  await expect(page.locator('#dlg-assistent-kantoor').getByRole('button', { name: 'Wat is te laat?' })).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(zichtbaarNu).toEqual(['kolom-assistent-kantoor']); await expect(page.locator('#assistent-kantoor-t')).toBeFocused();
  // Ligt er een venster over de pagina, dan komt er geen lade overheen.
  await page.click('#open-klein'); await page.setViewportSize({ width: 1100, height: 800 });
  await expect.poll(zichtbaarNu).toEqual(['dlg-klein']);
  await expect(page.locator('#kolom-assistent-kantoor')).toHaveAttribute('hidden', '');   // echt dicht, niet alleen onzichtbaar
  await page.keyboard.press('Escape'); await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(zichtbaarNu).toEqual([]);
  // Wie op de pagina bezig is, krijgt geen lade over zijn werk.
  await page.keyboard.press('Control+j'); await page.locator('#knop-filter').focus(); await page.setViewportSize({ width: 1100, height: 800 });
  await expect.poll(zichtbaarNu).toEqual([]); await expect(page.locator('#knop-filter')).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 });
  // Afdrukken: alleen het werkvlak.
  await page.keyboard.press('Control+j'); await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#kolom-assistent-kantoor')).toBeHidden();
  await klaar();
});

for (const kleur of themas) {
  test(`v2 assistentkolom axe: naast de pagina en naast het stuk, ${kleur}`, async ({ browser }) => {
    for (const beeld of ['onderdelen', 'stuk']) {
      const { page, meldingen, klaar } = await naar(browser, beeld, { kleur });
      await page.keyboard.press('Control+j'); await expect(page.locator('.fk-assistentkolom:visible')).toHaveCount(1);
      await axe(page, `kolom, ${beeld}`);
      expect(meldingen).toEqual([]);
      await klaar();
    }
  });
}

test('v2 assistent uit: de reden staat heel in beeld, bij focus en als de app hem meldt', async ({ browser }) => {
  for (const viewport of [schermen.desktop, schermen.laptop, schermen.telefoon, { width: 360, height: 740 }]) {
    const { page, klaar } = await naar(browser, 'stuk', { viewport });
    await page.locator('#schil-stuk .fk-assistent').evaluate((e) => {
      const r = document.querySelector('#assistent-reden').cloneNode(true); r.id = 'reden-kop'; e.append(r);
      const k = e.querySelector('button'); k.setAttribute('aria-disabled', 'true'); k.setAttribute('aria-describedby', 'reden-kop');
    });
    const knop = page.locator('#schil-stuk .fk-assistent__knop'); const reden = page.locator('#reden-kop');
    const boven = () => reden.evaluate((e) => { const r = e.getBoundingClientRect(); return [[r.left + 2, r.top + r.height / 2], [r.right - 2, r.top + r.height / 2], [r.left + r.width / 2, r.bottom - 2]].every(([x, y]) => e.contains(document.elementFromPoint(x, y))); });
    await expect(reden).toBeHidden(); await expect(knop).toHaveAccessibleDescription('De assistent staat hier uit');
    await knop.focus();
    await expect(reden).toBeInViewport({ ratio: 1 }); expect(await boven(), `${viewport.width}`).toBe(true);
    await knop.blur(); await expect(reden).toBeHidden();
    await page.locator('#schil-stuk .fk-assistent').evaluate((e) => e.classList.add('is-gemeld'));
    await expect(reden).toBeInViewport({ ratio: 1 }); expect(await boven()).toBe(true);
    await klaar();
  }
});

test('v2 bovenbalk: krimpt in volgorde, schuift nooit opzij en de klantnaam blijft heel', async ({ browser }) => {
  test.setTimeout(120_000);
  const namen = ['Demo Bedrijf A B.V.', 'Voorbeeld Beheer en Exploitatie Noordelijke Provincies Demo B.V.'];
  for (const beeld of ['onderdelen', 'stuk']) {
    const { page, klaar } = await naar(browser, beeld);
    const balk = page.locator(beeld === 'stuk' ? '#schil-stuk .fk-boven' : '#schil .fk-boven');
    for (const naam of namen) {
      if (beeld === 'stuk') await balk.locator('.fk-klantkop__naam').evaluate((e, n) => { e.textContent = n; }, naam);
      else await balk.locator('.fk-boven__kantoor').evaluate((e, n) => { e.textContent = n; }, naam);
      for (const [width, height] of [[320, 256], [320, 700], [359, 740], [360, 740], [375, 812], [599, 800], [600, 800], [720, 450], [768, 1024], [1023, 768], [1024, 768], [1100, 800], [1101, 800], [1279, 800], [1280, 800], [1440, 900]]) {
        await page.setViewportSize({ width, height });
        const waar = `${beeld} ${width}x${height} ${naam}`;
        const m = await balk.evaluate((b) => {
          const zicht = (css) => { const e = b.querySelector(css); const r = e?.getBoundingClientRect(); return Boolean(e?.checkVisibility() && r.width > 2); };
          const vakken = [...b.querySelectorAll('button, a, .fk-klantkop__naam, .fk-boven__kantoor')].filter((e) => e.checkVisibility() && !e.closest('[popover]')).map((e) => ({ e, r: e.getBoundingClientRect() }));
          const uit = vakken.filter(({ e, r }) => r.left < 0 || r.right > innerWidth + 0.5 || e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline').map(({ e }) => e.className);
          const over = [];
          vakken.forEach((a, i) => vakken.slice(i + 1).forEach((c) => { if (!a.e.contains(c.e) && a.r.left < c.r.right - 1 && c.r.left < a.r.right - 1 && a.r.top < c.r.bottom - 1 && c.r.top < a.r.bottom - 1) over.push(`${a.e.className} / ${c.e.className}`); }));
          return { uit, over, breed: document.documentElement.scrollWidth - innerWidth, zoek: zicht('.fk-zoek'), bel: zicht('.fk-bel'), assistent: zicht('.fk-assistent__knop'), woord: zicht('.fk-assistent__tekst'), toetsK: zicht('.fk-zoek .fk-toets'), toetsJ: zicht('.fk-assistent .fk-toets'),
            klein: vakken.filter(({ e, r }) => e.matches('button') && (r.width < 43.5 || r.height < 43.5)).map(({ e }) => e.className) };
        });
        expect([m.uit, m.over], waar).toEqual([[], []]);
        expect(m.breed, waar).toBeLessThanOrEqual(0);
        expect([m.zoek, m.bel, m.assistent, m.woord, m.toetsJ], waar).toEqual([true, true, width >= 360, width > 1100, width >= 1280]);
        if (width < 1024) expect(m.toetsK, waar).toBe(false);
        if (width === 1440) expect(m.toetsK, waar).toBe(true);
        if (width < 600) expect(m.klein, waar).toEqual([]);
      }
    }
    await klaar();
  }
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
