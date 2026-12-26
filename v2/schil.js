/*
 * Finsera UI v2 — de schil op een smal scherm. Onder 1280 px klapt de rechterkolom in, onder 1024 px ook de linker.
 * Alleen nodig in kale HTML. In Preact render je dezelfde staat zelf:
 *   - `is-links-open` of `is-rechts-open` op .fk-schil (nooit allebei);
 *   - `aria-expanded` op de knoppen .fk-wissel-links en .fk-wissel-rechts (css toont ze alleen als ze nodig zijn);
 *   - Esc sluit en zet de focus terug op de knop; na een routewissel zijn beide dicht.
 *
 *   <button type="button" class="fk-knop fk-knop--stil fk-wissel-rechts" data-fk-wissel="rechts" aria-expanded="false" aria-controls="details">Details</button>
 *   import { koppelSchil } from 'finsera-ui/v2/schil.js';
 *   const { sluit, dispose } = koppelSchil(document.querySelector('.fk-schil'));
 */
export function koppelSchil(schil) {
  const knoppen = () => [...schil.querySelectorAll('[data-fk-wissel]')];

  function zet(kant) {
    for (const k of ['links', 'rechts']) schil.classList.toggle(`is-${k}-open`, k === kant);
    for (const b of knoppen()) b.setAttribute('aria-expanded', String(b.dataset.fkWissel === kant));
  }
  const openKant = () => ['links', 'rechts'].find((k) => schil.classList.contains(`is-${k}-open`)) ?? null;

  const klik = (e) => {
    const knop = e.target.closest('[data-fk-wissel]');
    if (!knop) return;
    const kant = knop.dataset.fkWissel;
    const open = openKant() !== kant;
    zet(open ? kant : null);
    if (open) {
      const kolom = schil.querySelector(`.fk-${kant}`);
      if (kolom) { if (!kolom.hasAttribute('tabindex')) kolom.tabIndex = -1; kolom.focus({ preventScroll: true }); }
    }
  };
  const toets = (e) => {
    const kant = openKant();
    if (e.key !== 'Escape' || e.defaultPrevented || !kant || e.target.closest?.('dialog, [popover]')) return;
    e.preventDefault();
    zet(null);
    knoppen().find((b) => b.dataset.fkWissel === kant)?.focus();
  };
  schil.addEventListener('click', klik);
  schil.addEventListener('keydown', toets);
  return {
    sluit: () => zet(null),
    dispose() { schil.removeEventListener('click', klik); schil.removeEventListener('keydown', toets); },
  };
}
