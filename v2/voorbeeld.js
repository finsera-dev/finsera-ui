/* Alleen voor index.html: laat de onderdelen van v2 werken in kale HTML. Hoort niet bij de library. */
import { maakTabs } from '../tabs.js';
import { koppel, open, sluit, bevestig } from './dialoog.js';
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

/* ---------- Bovenbalk: bel, assistent en zoeken ----------
   Een voorbeeld met vaste, verzonnen gegevens. In een app houdt de app de toestand zelf bij; dit laat de toetsen en de rollen zien. */
for (const n of ['a', 'b']) koppelPop($(`#knop-bel-${n}`), $(`#pop-bel-${n}`));
for (const knop of ['leeg', 'laden', 'fout']) koppelPop($(`#bel-${knop}`), $(`#pop-bel-${knop}`));
for (const a of $$('.fk-pop--meldingen a')) a.addEventListener('click', () => a.closest('[popover]').hidePopover());

const bijKlant = () => !$('[data-beeld=stuk]').hidden;
const zichtbareKnop = (css) => $$(css).find((b) => b.checkVisibility() && b.closest('.fk-boven'));

// De assistent: één inhoud, twee vormen. Vanaf 1280 px een kolom naast de pagina (aside, niet modaal), smaller de lade (dialog, modaal).
// Deelt hij de kolom met `fk-rechts--blijft`, dan is een laag scherm te klein voor allebei: ook dan de lade.
const wijd = matchMedia('(min-width: 1280px)');
const laag = matchMedia('(max-height: 699px)');
const past = () => wijd.matches && !(laag.matches && bijKlant());
const breed = { matches: past() };
// Waar was iemand het laatst bezig? De focus van nu zegt het niet: de stijl verbergt de kolom, en dan is de focus al weg voordat `change` komt.
let laatstInKolom = false;
for (const s of ['focusin', 'pointerdown']) addEventListener(s, (e) => { laatstInKolom = e.target instanceof Element && e.target.closest('.fk-assistentkolom') !== null; }, true);
const vormen = Object.fromEntries(['kantoor', 'klant'].map((n) => [n, { lade: $(`#dlg-assistent-${n}`), kolom: $(`#kolom-assistent-${n}`) }]));
const inVorm = () => { for (const { lade, kolom } of Object.values(vormen)) { const [van, naar] = breed.matches ? [lade, kolom] : [kolom, lade]; naar.append(...van.childNodes); } };
const nu = () => vormen[bijKlant() ? 'klant' : 'kantoor'];
const openVorm = () => Object.values(vormen).flatMap((v) => [v.lade, v.kolom]).find((e) => (e.matches('dialog') ? e.open : !e.hidden));
let assistentTerug = null;
function knopStand() {
  for (const b of $$('[data-assistent]')) {
    if (breed.matches) { b.removeAttribute('aria-haspopup'); b.setAttribute('aria-expanded', String(!nu().kolom.hidden)); } else { b.removeAttribute('aria-expanded'); b.setAttribute('aria-haspopup', 'dialog'); }
  }
}
function toonVorm() {
  const { lade, kolom } = nu();
  if (breed.matches) { kolom.hidden = false; $('.fk-dialoog__titel', kolom).focus({ preventScroll: true }); } else open(lade);
  knopStand();
}
function sluitAssistent(focus = true) {
  const e = openVorm();
  if (!focus) assistentTerug = null;
  if (e?.matches('dialog')) sluit(e);
  else if (e) { e.hidden = true; assistentTerug?.focus(); }
  knopStand();
}
function wisselAssistent() {
  if (openVorm()) { sluitAssistent(); return; }
  // Past de knop niet in de balk, dan gaat de focus straks terug naar het account.
  assistentTerug = zichtbareKnop('[data-assistent]') ?? $$('.fk-letters--ik').find((b) => b.checkVisibility());
  for (const p of $$(':popover-open')) p.hidePopover();   // een open bel ligt anders over de kolom
  toonVorm();
}
// Over de grens: wie in de assistent bezig is, houdt hem in de andere vorm. Wie op de pagina bezig is, krijgt geen lade over zijn werk: dan gaat hij dicht.
function opnieuwPassen() {
  if (breed.matches === past()) return;
  const was = openVorm();
  const blijft = was && (was.matches('dialog') || laatstInKolom);
  const terugNaar = assistentTerug;
  if (was) sluitAssistent(false);
  breed.matches = past();
  inVorm();
  if (blijft) { assistentTerug = terugNaar; toonVorm(); }
  knopStand();
}
for (const m of [wijd, laag]) m.addEventListener('change', opnieuwPassen);
// De knop van de rechterkolom sluit de assistent, zodat de eigen kolom weer in beeld komt. In de vangfase: voordat koppelSchil hem uitklapt.
for (const b of $$('[data-fk-wissel=rechts]')) b.closest('.fk-schil').addEventListener('click', (e) => {
  if (!b.contains(e.target) || !breed.matches || !openVorm()) return;
  e.stopPropagation();
  sluitAssistent(false);
  const kolom = document.getElementById(b.getAttribute('aria-controls'));
  kolom.tabIndex = -1;
  kolom.focus({ preventScroll: true });
}, true);
inVorm();
knopStand();
for (const b of $$('[data-assistent]')) b.addEventListener('click', wisselAssistent);
for (const { lade, kolom } of Object.values(vormen)) {
  koppel(lade);
  lade.addEventListener('close', () => { if (!openVorm()) assistentTerug?.focus(); });
  // Esc in de kolom sluit alleen de kolom; preventDefault zegt tegen de rest van de pagina dat de toets gebruikt is.
  kolom.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented && !e.repeat) { e.preventDefault(); sluitAssistent(); } });
  kolom.addEventListener('click', (e) => { if (e.target.closest('[data-sluit]')) sluitAssistent(); });
  const inhoud = breed.matches ? kolom : lade;
  // Een link volgen: de lade gaat dicht, de kolom blijft staan.
  for (const a of $$('a', inhoud)) a.addEventListener('click', () => { if (lade.open) sluitAssistent(false); });
  for (const b of $$('.fk-vraag__knop', inhoud)) b.addEventListener('click', () => {
    const dicht = b.getAttribute('aria-expanded') === 'true';
    const antwoord = document.getElementById(b.getAttribute('aria-controls'));
    b.setAttribute('aria-expanded', String(!dicht));
    antwoord.hidden = dicht;
    $('[data-zeg]', b.closest('.fk-stapel')).textContent = dicht ? '' : $('p', antwoord)?.textContent ?? '';
  });
}

const venster = $('#dlg-zoek');
const veld = $('#zoekveld');
const lijst = $('#zoeklijst');
koppel(venster);
const KLANTEN = [['DA', 'Demo Bedrijf A B.V.', 'KvK 00000001, Utrecht', 'za 31-01'], ['DB', 'Demo Bedrijf B B.V.', 'KvK 00000002, Zwolle', 'di 31-03'], ['LP', 'Lunchroom Proef', 'KvK 00000003, Breda', 'do 29-01']]
  .map(([letters, naam, sub, bij]) => ({ letters, naam, sub, bij, klant: true, href: '#stuk' }));
const STUKKEN = [['Drukkerij Voorbeeld B.V.', '2025-0418, 14-11-2025, te beoordelen', '1.234,56'], ['Drukkerij Voorbeeld B.V.', '2025-0431, 01-12-2025, goedgekeurd', '217,80'], ['Kantoorhuis Demo', '2025-0077, 21-11-2025, te beoordelen', '312,00']]
  .map(([naam, sub, bij]) => ({ icoon: 'file-text', naam, sub, bij, href: '#stuk' }));
const paginas = (namen, href) => namen.map((naam) => ({ icoon: 'arrow-right', naam, href }));
const GROEPEN = {
  kantoor: [['Klanten', KLANTEN], ["Pagina's", paginas(['Mijn werk', 'Taken', 'Deadlines', 'Medewerkers'], '#tabel')]],
  klant: [['Stukken', STUKKEN], ["Pagina's", paginas(['Te beoordelen', 'Bank', 'Btw'], '#stuk')]],
};
const TEKST = { kantoor: 'Zoek klant of pagina', klant: 'Zoek stuk of relatie bij Demo Bedrijf A B.V.' };
let bereik = 'kantoor';
let stand = '';
let terug = null;
let zegKlok;
const maak = (naam, klasse, ...kinderen) => { const e = document.createElement(naam); if (klasse) e.className = klasse; e.append(...kinderen); return e; };
const icoon = (naam) => { const e = maak('i', 'fk-icoon'); e.dataset.lucide = naam; return e; };
const zet = (e, attrs) => { for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const opties = () => $$('[role=option]', lijst);

function kies(i) {
  const l = opties();
  l.forEach((o, n) => o.setAttribute('aria-selected', String(n === i)));
  if (l[i]) { veld.setAttribute('aria-activedescendant', l[i].id); l[i].scrollIntoView({ block: 'nearest' }); } else veld.removeAttribute('aria-activedescendant');
}
function tekenZoek() {
  const w = veld.value.trim().toLowerCase();
  const plek = $('#zoek-stand');
  plek.replaceChildren();
  const groepen = stand ? [] : GROEPEN[bereik].map(([kop, l]) => [kop, l.filter((x) => !w || `${x.naam} ${x.sub ?? ''} ${x.bij ?? ''}`.toLowerCase().includes(w))]).filter(([, l]) => l.length);
  let n = 0;
  lijst.replaceChildren(...groepen.map(([kop, l], g) => {
    const h = zet(maak('div', 'fk-zoekgroep__kop', kop), { id: `zoekgroep-${g}`, role: 'presentation' });
    return zet(maak('div', 'fk-zoekgroep', h, ...l.map((x) => {
      const teken = x.letters ? zet(maak('span', 'fk-letters fk-letters--s', x.letters), { 'aria-hidden': 'true' }) : icoon(x.icoon);
      const tekst = maak('span', 'fk-zoekregel__tekst', maak('span', x.sub ? 'fk-vet' : '', x.naam), ...(x.sub ? [maak('span', 'fk-zoekregel__sub', x.sub)] : []));
      return zet(maak('a', 'fk-zoekregel', teken, tekst, ...(x.bij ? [maak('span', 'fk-zoekregel__bij', x.bij)] : [])), { id: `zoekregel-${n++}`, role: 'option', 'aria-selected': 'false', tabindex: '-1', href: x.href });
    })), { role: 'group', 'aria-labelledby': `zoekgroep-${g}` });
  }));
  lijst.hidden = n === 0;
  veld.setAttribute('aria-expanded', String(n > 0));
  if (stand === 'laden') plek.append(...[1, 2, 3].map(() => zet(maak('div', 'fk-skelet fk-skelet--rij', maak('span', 'fk-skelet'), maak('span', 'fk-skelet fk-skelet--kort')), { 'aria-hidden': 'true' })));
  else if (stand === 'fout') {
    const knop = zet(maak('button', 'fk-knop fk-knop--klein', 'Opnieuw proberen'), { type: 'button' });
    knop.addEventListener('click', () => { stand = ''; veld.focus(); tekenZoek(); });
    plek.append(zet(maak('div', 'fk-strook fk-strook--blok', icoon('circle-minus'), maak('span', 'fk-strook__tekst', 'Klanten en pagina\'s ophalen is niet gelukt.'), knop), { role: 'alert' }));
  } else if (!n) plek.append(maak('p', 'fk-zoekmelding', bereik === 'klant' ? 'Niets gevonden bij Demo Bedrijf A B.V.' : 'Niets gevonden.'));
  // Eén duidelijke treffer staat klaar voor Enter. Bij meer dan één klant kiest iemand eerst zelf.
  kies(w && opties().length && (groepen[0][1].filter((x) => x.klant).length < 2) ? 0 : -1);
  globalThis.lucide?.createIcons();
  clearTimeout(zegKlok);
  zegKlok = setTimeout(() => { $('#zoek-zeg').textContent = stand === 'laden' ? 'Wordt geladen' : stand === 'fout' ? '' : n ? `${n} gevonden` : 'Niets gevonden'; }, 500);
}
function openZoek(waar, knop, hoe = '') {
  bereik = waar; stand = hoe === 'leeg' ? '' : hoe; terug = knop;
  veld.value = hoe === 'leeg' ? 'qqq' : '';
  zet(veld, { 'aria-label': TEKST[waar], placeholder: TEKST[waar] });
  $('#zoek-klantregel').hidden = waar !== 'klant';
  $('#zoek-zeg').textContent = '';
  tekenZoek();
  open(venster);
}
for (const b of $$('[data-zoek]')) b.addEventListener('click', () => openZoek(b.dataset.zoek, b, b.dataset.stand));
veld.addEventListener('input', tekenZoek);
veld.addEventListener('keydown', (e) => {
  const l = opties();
  const i = l.findIndex((o) => o.getAttribute('aria-selected') === 'true');
  if (e.isComposing || !l.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
  e.preventDefault();
  if (e.repeat && e.key === 'Enter') return;
  if (e.key === 'Enter' && i >= 0) l[i].click();
  else if (e.key === 'ArrowUp') kies(i <= 0 ? l.length - 1 : i - 1);
  else kies((i + 1) % l.length);
});
lijst.addEventListener('click', (e) => { if (e.target.closest('a') && !e.metaKey && !e.ctrlKey) { terug = null; sluit(venster); } });
$('#zoek-sluit-klant').addEventListener('click', () => { terug = null; sluit(venster); location.hash = '#onderdelen'; });
venster.addEventListener('close', () => { clearTimeout(zegKlok); veld.value = ''; lijst.replaceChildren(); terug?.focus(); });

/* Een ander beeld is hier wat een andere klant is in een app: zoeken en de assistent gaan dicht. Binnen hetzelfde beeld blijft de kolom staan. */
addEventListener('hashchange', () => {
  terug = null;
  if (venster.open) sluit(venster);
  const e = openVorm();
  if (e && (e.matches('dialog') || !e.closest('.fk-schil').checkVisibility())) sluitAssistent(false);
  opnieuwPassen();
  knopStand();
});

/* Ook in een invoerveld, maar niet als er al een venster openstaat. Dezelfde toets sluit zijn eigen venster weer. */
addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.repeat || !['k', 'j'].includes(e.key.toLowerCase())) return;
  if ($('.fk-schil:not([hidden] *)') === null) return;                        // niet op het inlogscherm
  const zoeken = e.key.toLowerCase() === 'k';
  const eigen = zoeken ? venster : nu().lade;
  if (!eigen.open && $('dialog[open]')) return;
  e.preventDefault();
  if (zoeken && venster.open) sluit(venster);
  else if (zoeken) openZoek(bijKlant() ? 'klant' : 'kantoor', zichtbareKnop('[data-zoek]'));
  else wisselAssistent();
});
