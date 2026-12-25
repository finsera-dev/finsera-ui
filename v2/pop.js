/*
 * Finsera UI v2 — klein venster bij een knop (menu, filter, account), op het native popover-attribuut.
 * De browser regelt openen, Esc, een klik ernaast en de focus terug naar de knop; dit bestand zet hem alleen op zijn plek.
 *
 *   <button type="button" class="fk-knop" popovertarget="filter" aria-haspopup="dialog">Filter</button>
 *   <div class="fk-pop" id="filter" popover role="dialog" aria-label="Filteren">…</div>
 *
 *   import { koppelPop } from 'finsera-ui/v2/pop.js';
 *   const opruimen = koppelPop(knop, pop);
 *
 * De plek wordt met element.style gezet (via het DOM, niet als attribuut); dat mag onder `style-src 'self'`.
 */
const RAND = 12;
const RUIMTE = 6;

export function plaatsPop(knop, pop) {
  const k = knop.getBoundingClientRect();
  const p = pop.getBoundingClientRect();
  // Lijnt uit op de linkerkant van de knop; past dat niet, dan op de rechterkant.
  const links = k.left + p.width <= innerWidth - RAND ? k.left : k.right - p.width;
  const onder = k.bottom + RUIMTE;
  const boven = onder + p.height > innerHeight - RAND && k.top - RUIMTE - p.height >= RAND ? k.top - RUIMTE - p.height : onder;
  pop.style.left = `${Math.max(RAND, Math.min(links, innerWidth - RAND - p.width))}px`;
  pop.style.top = `${Math.max(RAND, Math.min(boven, innerHeight - RAND - p.height))}px`;
}

export function koppelPop(knop, pop) {
  knop.setAttribute('aria-expanded', 'false');
  const wissel = (e) => {
    const open = e.newState === 'open';
    knop.setAttribute('aria-expanded', String(open));
    if (open) requestAnimationFrame(() => plaatsPop(knop, pop));   // vóór de eerste keer tekenen
  };
  const opnieuw = () => { if (pop.matches(':popover-open')) plaatsPop(knop, pop); };
  pop.addEventListener('beforetoggle', wissel);
  addEventListener('resize', opnieuw);
  return () => { pop.removeEventListener('beforetoggle', wissel); removeEventListener('resize', opnieuw); };
}
