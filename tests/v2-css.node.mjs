/* Controles op de tekst van v2: voorvoegsel, tokens, donker, uitgaven en documentatie. Geen browser nodig. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import postcss from 'postcss';

const lees = (pad) => readFileSync(new URL(`../${pad}`, import.meta.url), 'utf8');
const tokens = postcss.parse(lees('v2/tokens.css'));
const onderdelen = postcss.parse(lees('v2/components.css'));

// Splitst op komma's buiten haakjes.
const delen = (selector) => selector.split(/,(?![^(]*\))/).map((d) => d.trim());

test('elke selector begint bij een fk-klasse, dus geen kaal element en geen fs-klasse', () => {
  const fout = [];
  onderdelen.walkRules((regel) => {
    for (const s of postcss.list.comma(regel.selector)) {
      const begin = s.replace(/^:where\(/, '').replace(/^:is\(/, '').replace(/^(a|button|html:has\((> )?)(?=\.fk-)/, '');
      const opSorteer = s.startsWith('[aria-sort') && s.includes('> .fk-sorteer');
      if (!begin.startsWith('.fk-') && !opSorteer) fout.push(s);
      if (/\.fs-/.test(s)) fout.push(s);
    }
  });
  assert.deepEqual(fout, []);
});

test('tokens: alleen --fk-variabelen op :root', () => {
  tokens.walkRules((regel) => { for (const s of delen(regel.selector)) assert.match(s, /^:root/); });
  tokens.walkDecls(/^--/, (d) => assert.match(d.prop, /^--fk-/));
});

test('donker staat er twee keer (gekozen en van het systeem) en is gelijk', () => {
  const blok = (toets) => {
    const uit = {};
    tokens.walkAtRules('media', (m) => {
      if (!toets(m.params)) return;
      m.walkRules((r) => {
        const app = r.selector.match(/data-app="?(\w+)/)?.[1] ?? 'basis';
        uit[app] = r.nodes.filter((n) => n.type === 'decl').map((n) => `${n.prop}: ${n.value}`);
      });
    });
    return uit;
  };
  const gekozen = blok((p) => p === 'screen');
  const systeem = blok((p) => p.includes('prefers-color-scheme: dark'));
  assert.ok(Object.keys(gekozen).length >= 4, 'verwacht basis en drie apps');
  assert.deepEqual(gekozen, systeem);
});

test('elk gebruikt token bestaat', () => {
  const bekend = new Set();
  tokens.walkDecls(/^--fk-/, (d) => bekend.add(d.prop));
  onderdelen.walkDecls(/^--fk-/, (d) => bekend.add(d.prop));
  const vrij = new Set(['--fk-huisstijl', '--fk-huisstijl-tekst']); // zet de app, altijd met een terugval
  const mist = new Set();
  for (const css of [tokens, onderdelen]) css.walkDecls((d) => { for (const [, naam] of d.value.matchAll(/var\((--[\w-]+)/g)) if (!bekend.has(naam) && !vrij.has(naam)) mist.add(naam); });
  assert.deepEqual([...mist], []);
});

test('geen verloop en geen kleur buiten tokens.css', () => {
  const css = lees('v2/components.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /gradient\(|#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});

test('voorbeeld en js: geen style-attribuut, geen innerHTML', () => {
  assert.doesNotMatch(lees('v2/index.html'), /\sstyle=|<style|\son\w+=/);
  for (const f of ['dialoog', 'schil', 'pop', 'voorbeeld']) assert.doesNotMatch(lees(`v2/${f}.js`).replace(/\/\*[\s\S]*?\*\//g, ''), /innerHTML|outerHTML|insertAdjacentHTML|cssText|setAttribute\('style/);
});

test('package.json geeft v2 uit en de lettertypes staan in de map', () => {
  const pakket = JSON.parse(lees('package.json'));
  assert.ok(pakket.files.includes('v2'));
  assert.equal(pakket.exports['./v2/*'], './v2/*');
  const urls = [...lees('v2/tokens.css').matchAll(/url\(["']?([^"')]+\.woff2)/g)].map((m) => m[1]);
  assert.ok(urls.length >= 2);
  for (const u of urls) assert.ok(!/^https?:/.test(u) && existsSync(new URL(`../v2/${u.replace('./', '')}`, import.meta.url)), u);
  assert.ok(existsSync(new URL('../v2/lettertype/OFL.txt', import.meta.url)));
});

test('elke klasse staat in ONDERDELEN.md, en de documentatie noemt geen klasse die niet bestaat', () => {
  const inCss = new Set();
  onderdelen.walkRules((r) => { for (const [, k] of r.selector.matchAll(/\.(fk-[\w-]+)/g)) inCss.add(k); });
  const inDoc = new Set([...lees('v2/ONDERDELEN.md').matchAll(/(?<![\w/-])(fk-[a-z0-9]+(?:(?:-|__|--)[a-z0-9]+)*)/g)].map((m) => m[1]));
  const haken = new Set(['fk-bewaak', 'fk-wissel']); // data-attributen
  assert.deepEqual([...inCss].filter((k) => !inDoc.has(k)), [], 'niet beschreven');
  assert.deepEqual([...inDoc].filter((k) => !inCss.has(k) && !haken.has(k)), [], 'beschreven maar niet in de css');
});

test('index.html gebruikt alleen bestaande klassen', () => {
  const inCss = new Set();
  onderdelen.walkRules((r) => { for (const [, k] of r.selector.matchAll(/\.([\w-]+)/g)) inCss.add(k); });
  const mist = new Set();
  for (const [, lijst] of lees('v2/index.html').matchAll(/class="([^"]*)"/g)) for (const k of lijst.split(/\s+/)) if (k && !inCss.has(k)) mist.add(k);
  assert.deepEqual([...mist], []);
});
