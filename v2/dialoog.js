/*
 * Finsera UI v2 — dialogen in de nieuwe stijl. Het gedrag komt uit ../dialoog.js (focus, Esc, klik ernaast, tabs);
 * hier staat alleen wat de fs-klassen vastlegde: `bevestig()` en de vraag bij niet-opgeslagen wijzigingen.
 *
 *   import { koppel, open, sluit, bevestig } from 'finsera-ui/v2/dialoog.js';
 *   const opruimen = koppel(el);            // eenmalig per <dialog class="fk-dialoog">
 *   open(el);
 *   if (await bevestig({ titel: 'Taak verwijderen?', tekst: '…', bevestigtekst: 'Taak verwijderen', gevaarlijk: true })) { … }
 *
 * Verschil met v1: zet `data-fk-bewaak` op de <dialog> in plaats van `data-bewaak-wijzigingen` (die toont de oude stijl).
 * De knoppen worden met DOM-functies gemaakt: geen innerHTML en geen style-attribuut, dus geschikt voor een strikte CSP.
 */
import { koppel as basisKoppel, open, sluit, isGewijzigd } from '../dialoog.js';

export { open, sluit, isGewijzigd };

export function koppel(dialoog) {
  let begonErnaast = false;

  async function vraag(reden) {
    // De vraag is zelf modaal, dus er kan er nooit een tweede naast komen.
    const weg = await bevestig({
      titel: 'Wijzigingen weggooien?',
      tekst: 'Je hebt wijzigingen die nog niet zijn opgeslagen. Als je nu sluit, gaan ze verloren.',
      bevestigtekst: 'Wijzigingen weggooien', annuleertekst: 'Verder bewerken', gevaarlijk: true,
    });
    if (weg) dialoog.close(reden);
  }
  const bewaakt = () => dialoog.hasAttribute('data-fk-bewaak') && isGewijzigd(dialoog);
  const houTegen = (e, reden) => { e.preventDefault(); e.stopImmediatePropagation(); vraag(reden); };

  const neer = (e) => { begonErnaast = e.target === dialoog; };
  const klik = (e) => {
    const knop = e.target.closest?.('[data-sluit]');
    if ((knop || (e.target === dialoog && begonErnaast)) && bewaakt()) houTegen(e, knop ? knop.dataset.sluit || '' : 'achtergrond');
  };
  const annuleer = (e) => { if (e.target === dialoog && bewaakt()) houTegen(e, 'esc'); };

  // Vóór de luisteraars van ../dialoog.js en in de vangfase: zo sluit die niet voordat er is gevraagd.
  dialoog.addEventListener('pointerdown', neer, true);
  dialoog.addEventListener('click', klik, true);
  dialoog.addEventListener('cancel', annuleer, true);
  const basisWeg = basisKoppel(dialoog);

  return () => {
    dialoog.removeEventListener('pointerdown', neer, true);
    dialoog.removeEventListener('click', klik, true);
    dialoog.removeEventListener('cancel', annuleer, true);
    basisWeg();
  };
}

let teller = 0;
const maak = (naam, klasse, tekst) => {
  const el = document.createElement(naam);
  if (klasse) el.className = klasse;
  if (tekst) el.textContent = tekst;
  return el;
};

/**
 * Bevestiging vóór iets onomkeerbaars. Geeft `true` bij bevestigen, `false` bij annuleren, Esc of een klik ernaast.
 * `klant` ({ naam, kvk }) staat groot in het venster: wie vastlegt, ziet bij wie. De veilige keuze krijgt de focus.
 */
export function bevestig({ titel, tekst = '', klant = null, bevestigtekst = 'Bevestigen', annuleertekst = 'Annuleren', gevaarlijk = false }) {
  const id = `fk-bevestig-${++teller}`;
  const dialoog = maak('dialog', 'fk-dialoog');
  dialoog.setAttribute('role', gevaarlijk ? 'alertdialog' : 'dialog');
  dialoog.setAttribute('aria-labelledby', `${id}-titel`);

  const vorm = maak('form', 'fk-dialoog__vorm');
  vorm.method = 'dialog';
  const kop = maak('div', 'fk-dialoog__kop');
  const h = maak('h2', 'fk-dialoog__titel', titel);
  h.id = `${id}-titel`;
  kop.append(h);
  const lijf = maak('div', 'fk-dialoog__lijf');
  const inhoud = maak('div', 'fk-dialoog__inhoud fk-stapel');
  inhoud.id = `${id}-tekst`;
  if (klant) {
    const wie = maak('div', 'fk-wie');
    const letters = maak('span', 'fk-letters', klant.naam.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase());
    letters.setAttribute('aria-hidden', 'true');
    const naam = maak('div');
    naam.append(maak('span', 'fk-wie__naam', klant.naam));
    if (klant.kvk) naam.append(maak('span', 'fk-zacht', `KvK ${klant.kvk}`));
    wie.append(letters, naam);
    inhoud.append(wie);
  }
  if (tekst) inhoud.append(maak('p', '', tekst));
  if (klant || tekst) dialoog.setAttribute('aria-describedby', inhoud.id);
  lijf.append(inhoud);
  const voet = maak('div', 'fk-dialoog__voet');
  const nee = maak('button', 'fk-knop', annuleertekst);
  nee.value = 'nee';
  nee.autofocus = true;
  const ja = maak('button', `fk-knop ${gevaarlijk ? 'fk-knop--gevaar' : 'fk-knop--hoofd'}`, bevestigtekst);
  ja.value = 'ja';
  voet.append(nee, ja);
  vorm.append(kop, lijf, voet);
  dialoog.append(vorm);
  document.body.append(dialoog);

  const opruimen = koppel(dialoog);
  return new Promise((klaar) => {
    dialoog.addEventListener('close', () => { opruimen(); dialoog.remove(); klaar(dialoog.returnValue === 'ja'); }, { once: true });
    dialoog.showModal();
  });
}
