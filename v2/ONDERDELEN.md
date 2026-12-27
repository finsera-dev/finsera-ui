# Finsera UI v2: onderdelen en hun html

De stijl van het kantoorplatform en de Boekassistent vanaf december 2026. Een levend voorbeeld van alles hieronder staat in `v2/index.html` (`node tests/serve.mjs 4173`, dan `http://127.0.0.1:4173/v2/index.html`). Een test bewaakt dat elke klasse uit `components.css` hier staat.

## Beginnen

```js
import 'finsera-ui/v2/tokens.css';       // eerst de tokens en het lettertype
import 'finsera-ui/v2/components.css';
```
```html
<html lang="nl" data-app="kantoor">      <!-- kantoor (standaard) | boekassistent | jaarrekening | finsera -->
<body class="fk-basis">
```

- `data-app` kiest de kleur van de schil, `data-theme="light|dark"` zet het thema vast; zonder `data-theme` volgt het de computer. Beide horen op `<html>`.
- De iconen in de voorbeelden staan als `[icoon]`. Dat is een Lucide-svg met `class="fk-icoon"` en `aria-hidden="true"`; maten: `fk-icoon--s` (13), standaard 16, `fk-icoon--l` (20). In een app: neem de svg-paden van Lucide over in een eigen component, of `<i data-lucide="…" class="fk-icoon">` met `createIcons()`.
- Geen style-attributen: kolombreedtes hebben klassen, een meter is een `<progress>`. Alles werkt onder `style-src 'self'` en `font-src 'self'`.
- De oude `fs-`onderdelen mogen tijdens het overzetten op dezelfde pagina staan. Laad dan de oude css eerst en zet om elk stuk oude opmaak een `<div class="fs-basis">`: daarbinnen ziet alles er precies uit als voorheen. Zet `fs-basis` en `fk-basis` niet samen op hetzelfde element.
- Kleur van een token overschrijven doe je niet, behalve `--fk-huisstijl` en `--fk-huisstijl-tekst` op het inlogscherm.

## Schil

```html
<a class="fk-spring" href="#inhoud">Naar de inhoud</a>
<div class="fk-schil">
  <header class="fk-boven">…</header>
  <div class="fk-rail">…</div>
  <div class="fk-blad">
    <nav class="fk-links" id="links" aria-label="…">…</nav>
    <main class="fk-midden" id="inhoud" tabindex="-1">…</main>
    <aside class="fk-rechts" id="rechts" aria-label="Details">…</aside>
  </div>
  <footer class="fk-balk" aria-label="Handelingen">…</footer>
</div>
```

| Klasse | Betekenis |
|---|---|
| `fk-schil--geen-links`, `fk-schil--geen-rechts` | er is geen linker- of rechterkolom; laat het element dan ook weg |
| `fk-schil--stuk` | werkstuk: brede rechterkolom voor de boeking naast het stuk |
| `is-links-open`, `is-rechts-open` op `fk-schil` | ingeklapte kolom is open (nooit allebei) |
| `fk-midden--grond` | iets donkerder vlak, voor een scherm met panelen |
| `fk-op-schil` | eigen vlak in de schilkleur: knoppen en focusrand krijgen de kleuren van de schil; samen met `fk-paneel__inhoud` ook de ondergrond |

Wat er gebeurt op smallere schermen:

| Breedte | Gewone schil | Met `fk-schil--stuk` |
|---|---|---|
| onder 1280 px | rechterkolom klapt in, knop `fk-wissel-rechts` verschijnt | linkerkolom (wachtrij) klapt in, knop `fk-wissel-links` verschijnt |
| onder 1024 px | ook de linkerkolom klapt in; `fk-balk__stand` en `fk-balk__acties--veel` verdwijnen, `fk-wissel-meer` verschijnt | idem voor de balk |
| onder 700 px | | boeking staat onder het stuk: alleen `fk-rechts__vast`, zonder `fk-rechts__sectie--bij`; `fk-wissel-rechts` toont alles |
| onder 600 px | rail wordt een rij tabs onderaan, handelingen erboven, knoppen en velden 44 px hoog, invoer 16 px | idem |

**Bovenbalk, kantoor**
```html
<header class="fk-boven">
  <span class="fk-boven__hoek"><span class="fk-appmerk fk-appmerk--l" data-merk="kantoor" aria-hidden="true">[icoon]</span></span>
  <span class="fk-boven__kantoor">Demo Kantoor</span>
  <span class="fk-boven__datum fk-alleen-breed">maandag 19 januari 2026</span>   <!-- fk-alleen-breed: weg onder 1100 px -->
  <div class="fk-boven__gereedschap">
    …zoeken, Assistent en bel: zie "Bovenbalk: zoeken, Assistent en bel"…
    <button type="button" class="fk-letters fk-letters--ik" popovertarget="account" aria-label="SV, account van S. de Vries">SV</button>
  </div>
</header>
```
**Bovenbalk, bij een klant** (in plaats van hoek, kantoor en datum)
```html
<a class="fk-knop fk-boven__sluit" href="…">[icoon]<span>Klant sluiten</span></a>   <!-- is-gevraagd: nadruk na een eerste Esc -->
<div class="fk-klantkop">
  <span class="fk-letters" aria-hidden="true">DA</span>
  <div class="fk-klantkop__tekst"><a class="fk-klantkop__naam" href="…">Demo Bedrijf A B.V.</a><span class="fk-klantkop__sub">KvK 00000001</span></div>
</div>
```
De volgorde in `fk-boven__gereedschap` ligt vast: tijdvak (alleen Boekassistent), zoeken, Assistent, bel, account. De precieze html staat onder "Bovenbalk: zoeken, Assistent en bel".

**Rail**
```html
<div class="fk-rail">
  <nav class="fk-rail__delen" aria-label="Boekassistent">
    <a class="fk-rail__item" href="…" aria-current="page">
      <span class="fk-rail__teken">[icoon, fk-icoon--l]</span><span class="fk-rail__naam">Stukken</span>
      <span class="fk-rail__aantal">12<span class="fk-alleen-lezer"> open</span></span>
    </a>
  </nav>
  <nav class="fk-rail__ander" aria-label="Andere apps bij Demo Bedrijf A B.V.">   <!-- alleen bij een klant -->
    <a class="fk-rail__item" href="…"><span class="fk-appmerk" data-merk="kantoor" aria-hidden="true">[icoon]</span>
      <span class="fk-rail__naam">Kantoor&shy;platform<span class="fk-rail__bij">2 open</span></span></a>
  </nav>
</div>
```
**Actiebalk.** Volgorde: menuknop, stand, bijzaken, handelingen, kolomknop, reden, hoofdknop.
```html
<footer class="fk-balk" aria-label="Handelingen">
  <button type="button" class="fk-knop fk-knop--stil fk-knop--icoon fk-wissel-links" data-fk-wissel="links" aria-controls="links" aria-expanded="false" aria-label="Menu">[icoon]</button>
  <span class="fk-balk__stand">Stuk 3 van 4</span>
  <span class="fk-balk__acties fk-balk__acties--veel">   <!-- --veel: bij twee of meer knoppen; zet ze dan ook in de pop van fk-wissel-meer -->
    <button type="button" class="fk-knop fk-knop--stil">Aanpassen <kbd class="fk-toets" aria-hidden="true">E</kbd></button>
  </span>
  <button type="button" class="fk-knop fk-knop--stil fk-wissel-meer" popovertarget="meer" aria-haspopup="dialog">Handelingen[icoon]</button>
  <button type="button" class="fk-knop fk-knop--stil fk-wissel-rechts" data-fk-wissel="rechts" aria-controls="rechts" aria-expanded="false">Details</button>
  <span class="fk-balk__reden" id="reden">Kies eerst een grootboekrekening</span>   <!-- waarom de hoofdknop niet kan -->
  <button type="button" class="fk-knop fk-knop--hoofd" aria-disabled="true" aria-describedby="reden">Goedkeuren bij Demo Bedrijf A</button>
</footer>
```

## Linkerkolom

```html
<div class="fk-links__kop"><h2 class="fk-links__titel">Te beoordelen</h2></div>   <!-- blijft staan bij schuiven -->
<h2 class="fk-menu__kop">Bouwstenen</h2>
<a class="fk-menu__item" href="…" aria-current="page"><span>Klanten</span><span class="fk-menu__aantal">12</span></a>

<nav class="fk-menu--wachtrij" aria-label="Stukken">
  <a class="fk-menu__item" href="…" aria-current="true"><span>Drukkerij Voorbeeld B.V.</span><span class="fk-menu__aantal">1.234,56</span>
    <span class="fk-menu__sub"><span class="fk-status fk-status--goed">[icoon]zeker</span><span>14-11</span></span></a>
</nav>

<div class="fk-tijdvak" role="group" aria-labelledby="tv">
  <h3 class="fk-tijdvak__kop" id="tv">Tijdvakken 2025</h3>
  <button type="button" class="fk-tijdvak__item" aria-pressed="true">[icoon]Q4<span class="fk-tijdvak__stand">in behandeling</span></button>
</div>
```

## Werkvlak en rechterkolom

```html
<a class="fk-terugstap" href="…">[icoon]Terug naar Klanten</a>   <!-- alleen als iemand uit een andere app komt -->
<div class="fk-kop">
  <div class="fk-kop__tekst"><h1 class="fk-kop__titel" tabindex="-1">Klanten</h1><p class="fk-kop__sub">12 klanten</p></div>
  <div class="fk-kop__acties"><span class="fk-kop__bedrag">€ 1.234,56</span><button type="button" class="fk-knop">…</button></div>
</div>
<div class="fk-inhoud">panelen onder elkaar, 16 px ertussen</div>
<section class="fk-sectie"><div class="fk-sectie__kop"><h2 class="fk-sectie__titel">…</h2></div><div class="fk-sectie__inhoud">…</div></section>   <!-- zonder kader, van rand tot rand -->

<aside class="fk-rechts">
  <div class="fk-rechts__vast">…</div>                <!-- blijft boven de tabs: de boeking -->
  <div class="fk-tabs" role="tablist">…</div>         <!-- plakt bovenaan -->
  <section class="fk-rechts__sectie"><h2 class="fk-rechts__titel">Deadlines</h2>…</section>
</aside>
```
`fk-naast` zet blokken in twee kolommen, `fk-naast--drie` in drie, `fk-naast--gelijk` maakt ze even hoog. `fk-keuzebalk` is de rij met zoekveld, filters en segmenten boven een tabel.

Het midden (en de body van een dialoog) meet zichzelf. `fk-weg-900`, `fk-weg-760`, `fk-weg-560`: verdwijnt als het werkvlak smaller is dan dat getal. `fk-smal-900`, `fk-smal-760`, `fk-smal-560`: verschijnt dan juist.

## Paneel, cijferkaart en lijst

```html
<section class="fk-paneel" aria-labelledby="t">
  <div class="fk-paneel__kop"><h2 class="fk-paneel__titel" id="t">Klanten</h2><span class="fk-paneel__aantal">12</span><button class="fk-knop fk-knop--klein fk-duw">…</button></div>
  <div class="fk-paneel__inhoud">…</div>                 <!-- of een fk-tabel of fk-lijst, zonder __inhoud -->
  <p class="fk-paneel__niets">Er zijn geen open vragen.</p>   <!-- leeg paneel: één regel -->
  <button type="button" class="fk-paneel__meer" aria-expanded="false">Nog 9 tonen</button>
  <div class="fk-paneel__voet">…</div>
</section>

<div class="fk-cijfers" role="group" aria-label="Filteren">   <!-- hooguit vier -->
  <button type="button" class="fk-cijfer fk-cijfer--fout" aria-pressed="false"><span class="fk-cijfer__waarde">1</span><span class="fk-cijfer__naam">Te laat</span></button>
  <div class="fk-cijfer fk-cijfer--nul"><span class="fk-cijfer__waarde">0</span><span class="fk-cijfer__naam">Blokkeert</span></div>
</div>

<ul class="fk-lijst"><li><a class="fk-lijst__item" href="…">
  <span class="fk-lijst__tekst">Demo Bedrijf A B.V.<span class="fk-lijst__sub">Te beoordelen</span></span><span class="fk-lijst__aantal">12</span>[icoon]</a></li></ul>

<dl class="fk-kenmerken"><dt>KvK</dt><dd>00000001</dd></dl>
<ol class="fk-verloop"><li class="fk-verloop__item"><span class="fk-verloop__wanneer">19-01-2026</span>Cijfers bijgewerkt</li></ol>
<ol class="fk-stappen"><li class="fk-stappen__stap is-af">Gegevens<span class="fk-alleen-lezer">, klaar</span></li><li class="fk-stappen__stap" aria-current="step">Apps</li></ol>
<label for="m">68 van 100 credits</label><progress class="fk-meter" id="m" max="100" value="68"></progress>   <!-- fk-meter--let: bijna op -->
```
Is een cijfer onbekend, schrijf dan "nog niet gemeld" en geen 0.

## Knoppen en keuzes

```html
<button type="button" class="fk-knop">Klant toevoegen</button>
```
| Klasse | Wanneer |
|---|---|
| `fk-knop--hoofd` | limoen, de volgende stap; hooguit één per scherm. Legt hij vast, dan noemt hij de klant |
| `fk-knop--vol` | vol in de kleur van de app: inloggen, of bewaren binnen een blok |
| `fk-knop--stil` | zonder rand: bijzaak, annuleren in een balk |
| `fk-knop--gevaar` | onomkeerbaar, altijd met `bevestig()` |
| `fk-knop--klein`, `fk-knop--icoon`, `fk-knop--breed` | maat; `--icoon` vraagt een `aria-label` |
| `aria-pressed="true"` | staat aan |
| `aria-disabled="true"` | kan nu niet: gestippeld, wel te focussen, met de reden via `aria-describedby`. De app vangt de klik zelf af |

```html
<kbd class="fk-toets" aria-hidden="true">N</kbd>
<div class="fk-segment" role="group" aria-label="Van wie"><button type="button" class="fk-segment__item" aria-pressed="true">Alle</button></div>
<div class="fk-tabs" role="tablist" aria-label="…"><button type="button" class="fk-tabs__tab" role="tab" id="a" aria-controls="pa" aria-selected="true">Stukken</button></div>
<div role="tabpanel" id="pa" aria-labelledby="a" tabindex="0">…</div>          <!-- gedrag: maakTabs() uit finsera-ui/tabs.js -->
<span class="fk-blokje">Status: open<button type="button" class="fk-blokje__weg" aria-label="Filter status weghalen">[icoon]</button></span>
<a class="fk-link" href="…">Koppeling in de tekst</a>
```

## Status, strook, merk en letters

```html
<span class="fk-status fk-status--blok">[icoon]blokkeert</span>
<span class="fk-status fk-status--let fk-status--vlak">[icoon]zonder stuk</span>   <!-- --vlak: gekleurd vlak, voor één die moet opvallen -->
<span class="fk-herkomst">[icoon]Uit Exact, bijgewerkt op 18-01-2026</span>
<div class="fk-strook fk-strook--blok" role="alert">[icoon]<span class="fk-strook__tekst">Bewaren is niet gelukt. Er is niets gewijzigd.</span><button class="fk-knop fk-knop--klein">Opnieuw proberen</button></div>
<span class="fk-appmerk fk-appmerk--s" data-merk="boekassistent" aria-hidden="true">[icoon]</span>
<a class="fk-inapp" href="…"><span class="fk-appmerk fk-appmerk--s" data-merk="jaarrekening" aria-hidden="true">[icoon]</span>Openen in Jaarrekening</a>
<span class="fk-letters" aria-hidden="true">DA</span>                                <!-- klant: vierkant -->
<span class="fk-letters fk-letters--persoon" aria-hidden="true">SV</span>             <!-- persoon: rond; fk-letters--niemand: open plek; fk-letters--ik: jij, in de bovenbalk; fk-letters--s: 26 px, in een lijst -->
```
| Soort | Betekenis | Icoon in het voorbeeld |
|---|---|---|
| `fk-status--jij` | wacht op jou | `arrow-right` |
| `fk-status--blok` | blokkeert | `circle-minus` |
| `fk-status--let` | let op | `triangle-alert` |
| `fk-status--goed` | klaar | `circle-check` |
| `fk-status--stil` | niet gestart, niet van toepassing | `circle` |

De strook kent `fk-strook--blok`, `fk-strook--let` en `fk-strook--goed`; zonder variant is het een mededeling. Direct in `fk-midden`, `fk-paneel` of `fk-rechts` loopt hij van rand tot rand.

Merkiconen: kantoor `layers`, boekassistent `receipt-text`, jaarrekening `file-chart-column`, finsera `shield`.

## Tabel

```html
<table class="fk-tabel" aria-labelledby="t">
  <colgroup><col class="fk-kol-44"><col><col class="fk-weg-560"><col class="fk-kol-96"><col class="fk-kol-36"></colgroup>
  <thead><tr>
    <th scope="col" class="fk-tabel__teken"><span class="fk-alleen-lezer">Kiezen</span></th>
    <th scope="col" aria-sort="ascending"><button type="button" class="fk-sorteer">Klant[icoon, fk-icoon--s]</button></th>
    <th scope="col" class="fk-weg-560">Volgende stap</th><th scope="col" class="fk-getal">Deadline</th>
    <th scope="col"><span class="fk-alleen-lezer">Openen</span></th></tr></thead>
  <tbody>
    <tr class="fk-tabel__groep"><th scope="rowgroup" colspan="2">Deze week</th><td class="fk-weg-560"></td><td colspan="2"></td></tr>
    <tr class="is-klikbaar" aria-current="true">
      <td class="fk-tabel__teken"><label class="fk-vinkvak"><input type="checkbox" class="fk-vink" aria-label="Demo Bedrijf A B.V. kiezen"></label></td>
      <th scope="row"><a class="fk-rijknop" href="…">Demo Bedrijf A B.V.</a><span class="fk-tabel__sub">KvK 00000001</span><span class="fk-tabel__sub fk-smal-560">12 stukken beoordelen</span></th>
      <td class="fk-weg-560">12 stukken beoordelen</td><td class="fk-getal">za 31-01</td><td class="fk-tabel__pijl" aria-hidden="true">[icoon]</td></tr>
  </tbody>
  <tfoot><tr>…</tr></tfoot>
</table>
```
- De kolombreedte staat op `<col>`: `fk-kol-36`, `fk-kol-44`, `fk-kol-64`, `fk-kol-80`, `fk-kol-96`, `fk-kol-112`, `fk-kol-128`, `fk-kol-160`, `fk-kol-200`, `fk-kol-240`. Een kolom zonder klasse krijgt de rest. Minstens één kolom blijft zonder.
- Een kolom die wegvalt heeft dezelfde klasse (zoals `fk-weg-560`) op de `col`, de `th` en elke `td`. Laat een `colspan` nooit over zo'n kolom lopen: vul aan met een lege cel, zoals in de groepsrij. Anders houdt de browser ruimte vrij voor een kolom die er niet is.
- Dichtheid: `fk-tabel--dicht` (32 px), standaard 40, `fk-tabel--ruim` (48). In de rechterkolom: `fk-tabel--strak`.
- Rijen: `is-klikbaar`, `is-af` (doorgestreept), `is-bij` (rij die bij de vorige hoort), `aria-current="true"` (waar Enter over gaat), `fk-tabel__som` (somrij in de body).
- Een brede tabel met alleen getallen mag zelf schuiven: `<div class="fk-tabelrand" tabindex="0" role="region" aria-labelledby="…">`.
- `tabel.js` hoort bij v1 en tekent `fs-`klassen. In v2 maakt de app de rijen zelf.

## Velden

```html
<div class="fk-vorm">
  <div class="fk-veld">
    <label class="fk-veld__label" for="kvk">KvK-nummer</label>
    <input class="fk-invoer" id="kvk" aria-invalid="true" aria-describedby="kvk-fout">
    <span class="fk-veld__fout" id="kvk-fout">Een KvK-nummer heeft 8 cijfers.</span>   <!-- of fk-veld__hulp -->
  </div>
  <div class="fk-veld fk-vorm__breed">…</div>                                <!-- over beide kolommen -->
</div>
<select class="fk-invoer fk-invoer--keuze">…</select>
<textarea class="fk-invoer fk-invoer--tekst"></textarea>
<input class="fk-invoer fk-invoer--getal" inputmode="decimal">

<label class="fk-kiesregel"><input type="checkbox" class="fk-vink">Ook de documenten</label>
<label class="fk-kiesregel"><input type="checkbox" class="fk-schakelaar" role="switch"><span>Vier ogen<span class="fk-kiesregel__sub">Een collega geeft akkoord</span></span></label>
<fieldset class="fk-keuzes"><legend class="fk-veld__label">Wat was dit?</legend>
  <label class="fk-keus"><input type="radio" class="fk-rondje" name="wat">4300 Huisvestingskosten</label></fieldset>
<div class="fk-sleepvlak">…<button type="button" class="fk-knop">Bestanden kiezen</button></div>   <!-- is-boven: er hangt een bestand boven -->
```

## Leeg, fout en laden

```html
<div class="fk-leeg"><span class="fk-leeg__teken">[icoon]</span><h2 class="fk-leeg__titel">Alles is beoordeeld</h2><p class="fk-zacht">…</p><button class="fk-knop">Stukken toevoegen</button></div>
<div class="fk-leeg fk-leeg--fout" role="alert">… wat er mis is, dat er niets gewijzigd is, en een knop "Opnieuw laden"</div>
<div role="status"><span class="fk-alleen-lezer">Klanten worden geladen</span>
  <div class="fk-skelet fk-skelet--rij" aria-hidden="true"><span class="fk-skelet"></span><span class="fk-skelet fk-skelet--kort"></span><span class="fk-skelet"></span><span class="fk-skelet"></span></div></div>
```

## Vensters

**Dialoog.** Gedrag uit `finsera-ui/v2/dialoog.js`.
```html
<dialog class="fk-dialoog" id="d" aria-labelledby="d-t" data-fk-bewaak>   <!-- fk-dialoog--middel (720) of fk-dialoog--groot (920) -->
  <form method="dialog" class="fk-dialoog__vorm">
    <div class="fk-dialoog__kop"><div class="fk-dialoog__koptekst"><h2 class="fk-dialoog__titel" id="d-t">Taak toevoegen</h2><p class="fk-dialoog__sub">Demo Bedrijf A B.V., KvK 00000001</p></div>
      <button type="button" class="fk-knop fk-knop--stil fk-knop--icoon" data-sluit aria-label="Sluiten">[icoon]</button></div>
    <div class="fk-dialoog__lijf"><div class="fk-dialoog__inhoud fk-stapel">…</div></div>   <!-- fk-dialoog__lijf--zij met een <aside class="fk-dialoog__zij"> ernaast -->
    <div class="fk-dialoog__voet"><button type="button" class="fk-knop" data-sluit>Annuleren</button><button class="fk-knop fk-knop--hoofd" value="bewaar">Taak toevoegen bij Demo Bedrijf A</button></div>
  </form>
</dialog>
```
```js
import { koppel, open, sluit, bevestig } from 'finsera-ui/v2/dialoog.js';
const opruimen = koppel(el);   // één keer per dialoog; Esc, klik ernaast en [data-sluit] sluiten
open(el);                      // onthoudt ook de begintoestand voor data-fk-bewaak
const ja = await bevestig({ titel, tekst, klant: { naam, kvk }, bevestigtekst, annuleertekst, gevaarlijk: true });
```
Over welke klant het gaat, staat groot in het venster: `<div class="fk-wie"><span class="fk-letters" aria-hidden="true">DB</span><div><span class="fk-wie__naam">Demo Bedrijf A B.V.</span><span class="fk-zacht">KvK 00000001</span></div></div>`. `bevestig()` doet dat zelf met `klant`.

**Pop** (menu, filter, account). Native popover; `finsera-ui/v2/pop.js` zet hem op zijn plek.
```html
<button type="button" class="fk-knop" id="k" popovertarget="p" aria-haspopup="dialog">Filter</button>
<div class="fk-pop" id="p" popover role="dialog" aria-label="Filteren">
  <p class="fk-pop__kop">Filter</p><div class="fk-pop__inhoud">…</div>
  <a class="fk-pop__item" href="…" aria-current="true">…</a>
  <div class="fk-pop__voet">…</div>
</div>
```
```js
import { koppelPop } from 'finsera-ui/v2/pop.js';
const opruimen = koppelPop(knop, pop);
```

**Toast.** `<div class="fk-toast">Taak afgerond<button type="button" class="fk-knop fk-knop--stil">Ongedaan maken</button></div>` in een element met `role="status"` dat er al staat. `toast.js` hoort bij v1.

**Schil op een smal scherm.** `koppelSchil(schil)` uit `finsera-ui/v2/schil.js`, of zet in Preact zelf `is-links-open` / `is-rechts-open` en `aria-expanded`.

## Bovenbalk: zoeken, Assistent en bel

Werkend voorbeeld: `v2/index.html#bovenbalk` (kantoor, met elke toestand) en `#stuk` (bij een klant). Er is geen aparte js-module: de vensters gebruiken `koppel`/`open`/`sluit` uit `v2/dialoog.js`, de bel gebruikt `v2/pop.js`, en de app houdt de toestand bij. `v2/voorbeeld.js` laat het gedrag zien, maar hoort niet bij de library.

**Eerst weghalen in de app.** De library regelt nu zelf het inkrimpen. Een eigen regel van de app voor `flex-wrap`, `flex` of `min-width` op `fk-boven`, `fk-boven__gereedschap` of `fk-klantkop` moet weg, ook die voor de telefoon. Anders krimpt zoeken niet en schuift de balk opzij. Dat geldt ook voor regels die `fk-toets` in de bovenbalk of de letters van de klant verbergen.

### De knoppen
```html
<div class="fk-boven__gereedschap">
  <button type="button" class="fk-knop fk-boven__tijdvak" popovertarget="tijdvak" aria-haspopup="dialog">[calendar]<span class="fk-alleen-lezer">Tijdvak: </span>Q4 2025[chevron-down, fk-icoon--s]</button>
  <button type="button" class="fk-zoek" aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K">[search]<span class="fk-zoek__tekst">Zoek<span class="fk-zoek__bij"> klant of pagina</span></span><kbd class="fk-toets" aria-hidden="true">⌘K</kbd></button>
  <span class="fk-assistent">
    <button type="button" class="fk-knop fk-assistent__knop" aria-haspopup="dialog" aria-keyshortcuts="Meta+J Control+J">[sparkle]<span class="fk-assistent__tekst">Assistent</span><kbd class="fk-toets" aria-hidden="true">⌘J</kbd></button>
  </span>
  <button type="button" class="fk-knop fk-bel" popovertarget="meldingen" aria-haspopup="dialog" aria-label="Meldingen, 4 open">[bell]<span class="fk-bel__aantal" aria-hidden="true">4</span></button>
  <button type="button" class="fk-letters fk-letters--ik" …>SV</button>
</div>
```
- Splits de zoektekst altijd na "Zoek": de rest staat in `fk-zoek__bij`, met de spatie erin. `fk-zoek__bij` is " klant of pagina", " bij deze klant", " stuk of relatie" of " kantoor of pagina".
- Buiten een Mac staat er `Ctrl K` en `Ctrl J` in de `fk-toets`.
- `fk-boven__tijdvak`: het eerste icoon verdwijnt op de telefoon. Zet het direct in de knop.

| Toestand van de bel | `aria-label` | `fk-bel__aantal` |
|---|---|---|
| er staat iets open | `Meldingen, 4 open` | `4` |
| niets open | `Meldingen, niets open` | weglaten |
| eerste keer laden | `Meldingen, worden geladen` | weglaten |
| ophalen mislukt | `Meldingen, aantal onbekend` | `?` |

**Assistent staat hier uit.** De knop blijft te focussen; de app vangt de klik af en opent niets.
```html
<span class="fk-assistent">   <!-- is-gemeld: reden blijft in beeld -->
  <button type="button" class="fk-knop fk-assistent__knop" aria-disabled="true" aria-describedby="assistent-uit">[sparkle]<span class="fk-assistent__tekst">Assistent</span></button>
  <span class="fk-assistent__reden" id="assistent-uit">De assistent staat hier uit</span>
</span>
```
De css toont de reden bij aanwijzen en bij focus. Bij een klik, een tik of ⌘J zet de app `is-gemeld` een paar seconden op `fk-assistent` en leest een `role="status"` dezelfde zin voor. Laat `fk-assistent__reden` weg als de assistent aan staat.

**Te smal voor Assistent.** Onder 360 px verdwijnt `fk-assistent`. Zet daarom in het accountmenu altijd ook dit; het verschijnt pas onder 360 px:
```html
<button type="button" class="fk-pop__item fk-alleen-smal">[sparkle]Assistent</button>   <!-- uit: aria-disabled="true" en de tekst "De assistent staat hier uit" -->
```

### Wat er wijkt
| Breedte | Bovenbalk |
|---|---|
| vanaf 1024 px | alles op één regel. Zoeken krimpt als eerste: eerst de bijzin, dan het woord, dan blijft het vergrootglas. Daarna breekt een lange klantnaam binnen zijn eigen vak |
| onder 1280 px | ⌘J weg; de assistent opent als lade in plaats van als kolom |
| tot en met 1100 px | Assistent alleen als icoon, `fk-alleen-breed` weg |
| onder 1024 px | geen enkele toets; past de klantnaam niet, dan gaat het gereedschap naar een tweede regel |
| onder 600 px | alles 44 px; zoeken, Assistent en bel als icoon; de klant op de eerste regel, het gereedschap op de tweede |
| onder 360 px | Assistent in het accountmenu |

De tekst van een ingekrompen knop blijft voor de schermlezer bestaan. Een klantnaam wordt nooit afgekapt.

### Zoekvenster
```html
<dialog class="fk-dialoog fk-dialoog--zoek" aria-label="Zoeken">
  <div class="fk-zoekveld">[search]
    <input class="fk-zoekveld__invoer" type="text" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="zoeklijst" aria-activedescendant="zr-0"
      aria-label="Zoek klant of pagina" placeholder="Zoek klant of pagina" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" autofocus>
    <button type="button" class="fk-knop fk-knop--stil fk-knop--icoon" data-sluit aria-label="Esc, zoeken sluiten"><kbd class="fk-toets" aria-hidden="true">Esc</kbd>[x]</button>
  </div>
  <div class="fk-dialoog__lijf">
    <div class="fk-zoeklijst" id="zoeklijst" role="listbox" aria-label="Gevonden">            <!-- hidden zonder regels -->
      <div class="fk-zoekgroep" role="group" aria-labelledby="zg-0">
        <div class="fk-zoekgroep__kop" id="zg-0" role="presentation">Klanten</div>
        <a class="fk-zoekregel" id="zr-0" role="option" aria-selected="true" tabindex="-1" href="…">
          <span class="fk-letters fk-letters--s" aria-hidden="true">DA</span>
          <span class="fk-zoekregel__tekst"><span class="fk-vet">Demo Bedrijf A B.V.</span><span class="fk-zoekregel__sub">KvK 00000001, Utrecht</span></span>
          <span class="fk-zoekregel__bij">za 31-01</span></a>
      </div>
      <div class="fk-zoekgroep" role="group" aria-labelledby="zg-1"><div class="fk-zoekgroep__kop" id="zg-1" role="presentation">Pagina's</div>
        <a class="fk-zoekregel" id="zr-1" role="option" aria-selected="false" tabindex="-1" href="…">[icoon]<span class="fk-zoekregel__tekst">Mijn werk</span></a></div>
    </div>
    <p class="fk-zoekmelding">En nog 3 klanten. Typ meer van de naam of het KvK-nummer.</p>     <!-- alleen als er meer is; altijd buiten de listbox -->
  </div>
  <div class="fk-strook"><span class="fk-strook__tekst">Je zoekt alleen bij deze klant. Voor een andere klant sluit je deze eerst.</span><button type="button" class="fk-knop fk-knop--klein">Klant sluiten</button></div>   <!-- alleen bij een klant, dan altijd -->
  <p class="fk-alleen-lezer" role="status"></p>                                             <!-- staat er altijd; na 500 ms "3 gevonden" of "Niets gevonden" -->
</dialog>
```
| Toestand | In `fk-dialoog__lijf` (listbox `hidden`, `aria-expanded="false"`, geen `aria-activedescendant`) |
|---|---|
| laden | drie keer `<div class="fk-skelet fk-skelet--rij" aria-hidden="true"><span class="fk-skelet"></span><span class="fk-skelet fk-skelet--kort"></span></div>`; de status zegt "Wordt geladen" |
| leeg | `<p class="fk-zoekmelding">Niets gevonden.</p>`, bij een klant "Niets gevonden bij Demo Bedrijf A B.V." |
| fout | `<div class="fk-strook fk-strook--blok" role="alert">[circle-minus]<span class="fk-strook__tekst">… ophalen is niet gelukt.</span><button type="button" class="fk-knop fk-knop--klein">Opnieuw proberen</button></div>` |
| deels gelukt | de strook van fout boven de listbox, die gewoon zichtbaar blijft |

Gedrag, in beide apps gelijk:
- De focus blijft in het veld. Pijl omlaag en omhoog verzetten `aria-selected` en `aria-activedescendant` (rond) en schuiven de regel in beeld. Precies één regel heeft `aria-selected="true"`, of geen.
- Zodra iemand typt is de eerste regel actief, behalve als er meer dan één klant gevonden is: dan is er nog geen actieve regel en zet Enter de eerste actief, zodat niemand per ongeluk de verkeerde klant opent. Enter op een actieve regel volgt de link. Negeer Enter bij `event.repeat` en `event.isComposing`.
- Een regel is een echte link: ⌘klik opent een nieuw tabblad. Een gewone klik sluit het venster.
- Bij sluiten is het veld leeg en gaat de focus naar de zoekknop. Volgt iemand een regel, dan gaat de focus naar de nieuwe pagina.
- Esc sluit alleen het venster. De browser doet dat zelf, maar de toetsaanslag komt ook bij `document` aan: laat Klant sluiten hem negeren als er een `dialog[open]` was.

### Meldingen
```html
<div class="fk-pop fk-pop--meldingen" id="meldingen" popover role="dialog" aria-label="Meldingen">
  <h2 class="fk-pop__kop">Meldingen</h2>                                   <!-- bij een klant: "Meldingen van deze klant", ook in aria-label -->
  <ul class="fk-pop__lijst">                                               <!-- hooguit 8 -->
    <li><a class="fk-pop__item" href="…"><span class="fk-pop__teken">[icoon of fk-appmerk--s]</span><span class="fk-pop__tekst"><span class="fk-pop__naam">Lunchroom Proef</span>Taak te laat sinds 16-01: …</span></a></li>
  </ul>
  <a class="fk-pop__item" href="…"><span class="fk-pop__teken">[arrow-right]</span><span class="fk-pop__tekst">Alles in Mijn werk</span></a>   <!-- meer dan 8: "Nog 5 in Mijn werk" -->
</div>
```
- Bij een klant staat er geen `fk-pop__naam`; de tekst zelf is dan `<span class="fk-vet">`. Over andere klanten hooguit: `<p class="fk-pop__voet fk-klein fk-zacht"><span>4 meldingen bij andere klanten. Je ziet ze na <b>Klant sluiten</b>.</span></p>`.
- Leeg: `<p class="fk-pop__inhoud fk-zacht">Niets nieuws.</p>` of "Niets nieuws bij deze klant.".
- Laden: `<p class="fk-alleen-lezer" role="status">Meldingen worden geladen</p>` met twee keer `fk-skelet--rij`, zoals bij zoeken.
- Fout: dezelfde `fk-strook--blok` met `role="alert"` en *Opnieuw proberen*; nooit "Niets nieuws.".
- Eén pop hoort bij één knop. Een klik op een regel sluit de pop.

### Assistent

De lade:
```html
<dialog class="fk-dialoog fk-dialoog--lade" aria-labelledby="as-t">
  <div class="fk-dialoog__kop">[sparkle]<div class="fk-dialoog__koptekst"><h2 class="fk-dialoog__titel" id="as-t" tabindex="-1" autofocus>Assistent</h2></div>
    <button type="button" class="fk-knop fk-knop--stil fk-knop--icoon" data-sluit aria-label="Assistent sluiten">[x]</button></div>
  <div class="fk-dialoog__lijf"><div class="fk-dialoog__inhoud fk-stapel">
    <p>Kent alleen Demo Bedrijf A B.V.</p>
    <p class="fk-zacht fk-klein">Deze antwoorden komen uit je eigen gegevens, zonder AI. Zelf een vraag typen kan nog niet.</p>
    <section class="fk-vraag">
      <h3><button type="button" class="fk-vraag__knop" aria-expanded="true" aria-controls="v1">Wat wacht op mij?[chevron-down]</button></h3>
      <div class="fk-vraag__antwoord" id="v1">                              <!-- hidden als aria-expanded="false" -->
        <p class="fk-vet">3 taken en 5 voorstellen wachten op jou.</p>
        <ul class="fk-lijst"><li><a class="fk-lijst__item" href="…"><span class="fk-lijst__tekst">5 voorstellen goedkeuren<span class="fk-lijst__sub">Demo Bedrijf C B.V.</span></span>[chevron-right]</a></li></ul>   <!-- hooguit 5 -->
        <p><a class="fk-link" href="…">Alles in Mijn werk</a></p>
      </div>
    </section>
    <p class="fk-alleen-lezer" role="status"></p>                           <!-- leest de eerste zin van het antwoord voor -->
  </div></div>
</dialog>
```
| Toestand van een antwoord | In `fk-vraag__antwoord` |
|---|---|
| leeg | `<p>Niets is te laat.</p>`, zonder lijst |
| laden | twee keer `fk-skelet--rij`, en `<p class="fk-alleen-lezer">Antwoord wordt opgezocht</p>` |
| fout | `fk-strook--blok` met `role="alert"` en *Opnieuw proberen* |

Dezelfde inhoud heeft twee vormen. De app kiest er één met `matchMedia('(min-width: 1280px)')`; er staat er nooit meer dan één in de pagina. Deelt de assistent de kolom met `fk-rechts--blijft` (zie hieronder), dan is een scherm lager dan 700 px te klein voor allebei: kies daar ook de lade.

| | Kolom, vanaf 1280 px | Lade, smaller en op de telefoon |
|---|---|---|
| element | `<aside class="fk-assistentkolom" aria-labelledby="as-t" tabindex="-1">`, een rechtstreeks kind van `fk-schil` | `<dialog class="fk-dialoog fk-dialoog--lade" aria-labelledby="as-t">` |
| binnenin | `fk-dialoog__kop` en `fk-dialoog__lijf`, precies als hierboven | zoals hierboven |
| modaal | nee: bovenbalk, pagina en actiebalk blijven helder en bruikbaar | ja, openen met `open()` |
| knop | `aria-expanded`, en `aria-controls` zolang hij open is; geen `aria-haspopup` | `aria-haspopup="dialog"` |
| sluiten | het kruis, nog eens de knop of ⌘J, of Esc met de focus in de kolom | Esc, het kruis, een klik ernaast of nog eens ⌘J |
| link in een antwoord | de kolom blijft staan | de lade gaat dicht |
| andere pagina van dezelfde klant | blijft staan; de antwoorden worden ververst | gaat dicht |

```html
<div class="fk-schil">…
  <div class="fk-blad">…</div>
  <aside class="fk-assistentkolom" id="assistent" aria-labelledby="as-t" tabindex="-1"> kop en lijf </aside>   <!-- dicht: weg, of hidden -->
  <footer class="fk-balk">…</footer>
</div>
```
- De css regelt de plek. De kolom ligt op de plek van de rechterkolom, onder de bovenbalk en boven de actiebalk. Heeft de pagina een `fk-rechts`, dan is die verborgen zolang de assistent open is; heeft de pagina er geen, dan wordt `fk-midden` smaller. De app hoeft `fk-schil--geen-rechts` niet aan te passen.
- Legt de hoofdknop iets vast wat in de rechterkolom staat, zet dan `fk-rechts--blijft` op `fk-rechts`. De kolom blijft in de bovenste helft staan en schuift daar zelf; de assistent staat eronder. Zo legt niemand met ⌘Enter iets vast wat niet in beeld is. Is er een `fk-rechts__vast`, zoals de boeking bij een stuk, dan blijft alleen dat deel. Zet de klasse er ook bij het laden en bij een fout op, anders springt de assistent bij het bladeren. Geef `fk-rechts` zolang `tabindex="0"`: hij schuift dan ook als er niets in staat om naartoe te tabben.
- Op andere pagina's komt `fk-wissel-rechts` in de actiebalk zolang de assistent op die plek staat. Een klik daarop sluit de assistent en zet de focus op `fk-rechts`.
- `tabindex="-1"` op de kolom hoort erbij: zonder dat valt de focus na een klik op gewone tekst op de pagina, en telt Esc daarna voor Klant sluiten. Zet hem ook op `fk-dialoog__lijf`, dan schuiven de pijltjestoetsen de tekst na zo'n klik.
- Openen zet de focus op de kop (`preventScroll`). Sluiten door de gebruiker zet hem op de assistentknop, of op het account als die knop niet zichtbaar is (`checkVisibility()`).
- Esc in de kolom roept `preventDefault()` aan. Klant sluiten en andere luisteraars laten een toets met `defaultPrevented` met rust. Staat de focus op de pagina, dan doet Esc wat hij daar altijd doet.
- De kolom is geen `dialog[open]`: J, K, N, pijltjes, ⌘Enter en ⌘K van de pagina werken door.
- Bij klantwissel, bij Klant sluiten en op een scherm waar de assistent uit staat gaan beide vormen dicht, zonder de focus te verzetten, en worden de antwoorden gewist.
- Verandert het venster van breedte over de 1280 px, dan gaat wat open is over in de andere vorm, met dezelfde vragen open. Eén uitzondering: wordt het smaller terwijl de focus niet in de kolom staat, dan gaat de assistent dicht. Anders schuift er een lade over het veld waarin iemand typt. Onthoud daarvoor de laatste `focusin`: de stijl verbergt de kolom voordat `change` komt, en dan is `document.activeElement` al leeg.
- Een open pop (`:popover-open`) gaat dicht als de assistent opent; anders ligt de bel over de kolom.

### Toetsen
⌘K en ⌘J (Ctrl op Windows) werken ook in een invoerveld, maar niet met Shift of Alt, niet bij `event.repeat` en niet als er een ander `dialog[open]` is. Roep altijd `preventDefault()` aan als de toets iets doet. Een open pop sluit vanzelf als een dialoog opent. J en K zonder ⌘ of Ctrl blijven van de pagina.

## Document naast de boeking

```html
<div class="fk-schil fk-schil--stuk">…
  <main class="fk-midden">
    <div class="fk-kop">…</div>
    <div class="fk-bak" tabindex="0" role="group" aria-label="Het stuk">
      <img class="fk-bak__beeld" src="…" alt="Factuur 2025-0418">            <!-- echt stuk: img, canvas of iframe; fk-bak__beeld--vult voor een lezer die de hoogte vult -->
      <article class="fk-papier">… <span class="fk-merkt">14-11-2025</span><span class="fk-nr">3</span>   <!-- nagetekend stuk, zoals een UBL -->
        <table class="fk-papier__tabel">…<tr class="fk-papier__som">…</tr></table></article>
    </div>
  </main>
  <aside class="fk-rechts" aria-label="Boeking">
    <div class="fk-rechts__vast">
      <section class="fk-rechts__sectie fk-rechts__sectie--bij"><dl class="fk-kenmerken">…</dl></section>   <!-- --bij: op een telefoon weg tot iemand Boeking opent -->
      <section class="fk-rechts__sectie"><h2 class="fk-rechts__titel">Journaalpost</h2><table class="fk-tabel fk-tabel--strak fk-tabel--dicht">…<th scope="row"><span class="fk-nr">1</span> 4500 Drukwerk</th>…</table></section>
    </div>
    <div class="fk-tabs" role="tablist">…</div>
```
Het nummer (`fk-nr`) op het stuk en in de boeking is hetzelfde. Papier blijft in donker licht.

## Inloggen

```html
<body class="fk-basis"><div class="fk-toegang">
  <div class="fk-toegang__merk"><img class="fk-toegang__logo" src="…" alt="Demo Kantoor"></div>
  <main class="fk-toegang__kaart"><h1 class="fk-toegang__titel">Inloggen bij Demo Kantoor</h1>
    … fk-veld … <button class="fk-knop fk-knop--vol fk-knop--breed">Inloggen</button>
    <div class="fk-toegang__scheiding">…</div></main>
  <p class="fk-toegang__voet">Geen account? …</p>
</div>
```
Ook voor de tweede stap, een nieuw wachtwoord en "geen toegang". De huisstijl van het kantoor mag alleen hier: `el.style.setProperty('--fk-huisstijl', kleur)` met `--fk-huisstijl-tekst` op `fk-toegang`. De app controleert zelf of dat paar genoeg contrast heeft.

## Hulpklassen

`fk-stapel` (onder elkaar), `fk-rij` en `fk-rij--breekt` (naast elkaar), `fk-duw` (naar rechts), `fk-getal` (rechts uitgelijnd), `fk-zacht`, `fk-klein`, `fk-vet`, `fk-accent`, `fk-fout`, `fk-let` (kleur of maat van tekst), `fk-heel` (breekt niet af), `fk-kort` (één regel met puntjes; nooit voor de naam van een klant), `fk-alleen-lezer` (alleen schermlezer).

## Tokens die een app mag gebruiken

Vlakken `--fk-vlak`, `--fk-kolom`, `--fk-inzet`, `--fk-grond`, `--fk-paneel`; tekst `--fk-tekst`, `--fk-tekst-zacht`; lijnen `--fk-lijn`, `--fk-lijn-2`, `--fk-rand`; betekenis `--fk-accent`, `--fk-jij`, `--fk-fout`, `--fk-let` (met `-zacht`); ruimte `--fk-r1` tot `--fk-r8`; maten `--fk-t-xs` tot `--fk-t-l`, `--fk-kop-s` tot `--fk-kop-l`.
