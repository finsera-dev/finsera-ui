/* Alleen voor index.html: laat de onderdelen van v2 werken in kale HTML. Hoort niet bij de library. */
import { maakTabs } from '../tabs.js';
import { koppel, open, bevestig } from './dialoog.js';
import { koppelSchil } from './schil.js';
import { koppelPop } from './pop.js';

const $ = (s, w = document) => w.querySelector(s);
const $$ = (s, w = document) => [...w.querySelectorAll(s)];
const wortel = document.documentElement;
globalThis.lucide?.createIcons();

/* Drie beelden in één bestand, gekozen met het #-deel. Een ander #-deel is een sectie binnen de onderdelen. */
const schillen = $$('.fk-schil').map(koppelSchil);
function toon() {
  const id = location.hash.slice(1);
  const beeld = ['stuk', 'inloggen'].includes(id) ? id : id === 'het-stuk' ? 'stuk' : 'onderdelen';
  for (const b of $$('[data-beeld]')) b.hidden = b.dataset.beeld !== beeld;
  for (const s of schillen) s.sluit();
  if (!wortel.dataset.appGekozen) kiesApp(beeld === 'stuk' ? 'boekassistent' : 'kantoor');
  for (const a of $$('#links .fk-menu__item')) { if (a.hash === `#${id || 'kleur'}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
  document.getElementById(id)?.scrollIntoView?.();
}
function kiesApp(app) {
  wortel.dataset.app = app;
  for (const b of $$('[data-kies-app]')) b.setAttribute('aria-pressed', String(b.dataset.kiesApp === app));
}
for (const b of $$('[data-kies-app]')) b.addEventListener('click', () => { wortel.dataset.appGekozen = '1'; kiesApp(b.dataset.kiesApp); });
for (const b of $$('[data-kies-thema]')) b.addEventListener('click', () => {
  if (b.dataset.kiesThema) wortel.dataset.theme = b.dataset.kiesThema; else delete wortel.dataset.theme;
  for (const x of $$('[data-kies-thema]')) x.setAttribute('aria-pressed', String(x === b));
});
addEventListener('hashchange', toon);
toon();

for (const t of ['#vb-tabs', '#rechts-tabs', '#stuk-tabs']) maakTabs($(t));
koppelPop($('#knop-filter'), $('#pop-filter'));
koppelPop($('#knop-meer'), $('#pop-meer'));
for (const n of ['a', 'b']) koppelPop($(`#knop-account-${n}`), $('#pop-account'));

let klok;
function toast(tekst) {
  const el = document.createElement('div');
  el.className = 'fk-toast';
  const knop = document.createElement('button');
  knop.type = 'button';
  knop.className = 'fk-knop fk-knop--stil';
  knop.textContent = 'Sluiten';
  knop.addEventListener('click', () => el.remove());
  el.append(tekst, knop);
  $('#toast-plek').replaceChildren(el);
  clearTimeout(klok);
  klok = setTimeout(() => el.remove(), 8000);
}
for (const [knop, dlg, zin] of [['#open-klein', '#dlg-klein', 'Taak toegevoegd bij Demo Bedrijf A'], ['#open-groot', '#dlg-groot', 'Rollen bewaard bij Demo Bedrijf A']]) {
  const d = $(dlg);
  koppel(d);
  $(knop).addEventListener('click', () => open(d));
  d.addEventListener('close', () => { if (d.returnValue === 'bewaar') toast(zin); d.returnValue = ''; $('form', d).reset(); });
}
$('#open-toast').addEventListener('click', () => toast('Taak afgerond'));
$('#open-bevestig').addEventListener('click', async () => {
  const ja = await bevestig({ titel: 'Taak verwijderen?', tekst: 'Dit kan niet ongedaan worden gemaakt.', klant: { naam: 'Demo Bedrijf A B.V.', kvk: '00000001' }, bevestigtekst: 'Taak verwijderen bij Demo Bedrijf A', gevaarlijk: true });
  toast(ja ? 'Taak verwijderd' : 'Niets verwijderd');
});
