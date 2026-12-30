import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { describeResult, figmaScript, fingerprints, mergeSnapshot, readSnapshot } from './figma-snapshots.mjs';

const map = JSON.parse(fs.readFileSync('figma-map.json', 'utf8')).components;
const button = readSnapshot('Button');
const hashOf = (snap, prop) => [...fingerprints(snap)].find(([, k]) => k === prop)[0];

/** Udaje Figmę: odsyła właściwości, których odcisku nie ma w zapisanym zrzucie. */
function figmaAnswer(stored, current) {
  const old = new Set(fingerprints(stored).keys());
  const r = {};
  for (const [h, k] of fingerprints(current)) {
    if (old.delete(h)) continue;
    if (k === 'variants') r.variants = current.variants;
    else (r.props ??= {})[k] = current.props[k];
  }
  if (old.size) r.gone = [...old];
  return r;
}

test('kod dla wszystkich komponentów z mapy ma sens składniowy i mieści się w limicie use_figma', () => {
  const code = figmaScript(Object.fromEntries(map.map((c) => [c.figmaNodeId, readSnapshot(c.name)])));
  assert.ok(code.length < 20000, `kod ma ${code.length} znaków, a agent przepisuje go w całości`);
  assert.doesNotMatch(code, /__TARGETS__|^\s*\/\//m);
  const AsyncFunction = (async () => {}).constructor;
  assert.doesNotThrow(() => new AsyncFunction('figma', code));
});

test('każdy komponent z mapy ma zrzut, a odciski w zrzucie się nie powtarzają', () => {
  for (const c of map) {
    const snap = readSnapshot(c.name);
    assert.ok(snap, `brak figma-snapshots/${c.name}.json`);
    assert.equal(fingerprints(snap).size, Object.keys(snap.props).length + 1, c.name);
  }
});

test('bez zmian w Figmie wynik jest pusty', () => {
  const r = figmaAnswer(button, button);
  assert.deepEqual(r, {});
  assert.deepEqual(describeResult(button, r), { status: 'bez zmian', lines: [], draft: undefined });
});

test('zmiana koloru drugiego tekstu i podmiana ikony są wykryte, reszta nie wraca', () => {
  const rich = readSnapshot('RichRadioContainer');
  const next = structuredClone(rich);
  next.props['parts.AL / tekst (2).kolor'] = { 'SOLID:shadcn colors/general/foreground': 'pozostałe' };
  next.props['parts.kbd - Nova.komponent'] = { 'kbd - Nova / Style=Default': 'pozostałe' };
  const r = figmaAnswer(rich, next);
  assert.deepEqual(Object.keys(r.props), ['parts.AL / tekst (2).kolor', 'parts.kbd - Nova.komponent']);
  assert.deepEqual(mergeSnapshot(rich, r).props, next.props);
  const { status, lines } = describeResult(rich, r);
  assert.equal(status, 'zmieniony');
  assert.equal(lines.length, 2);
  assert.match(lines.join('\n'), /tekst \(2\)\.kolor.*muted foreground.*general\/foreground.*wszystkie warianty/);
});

test('usunięta właściwość znika ze zrzutu, nowy komponent daje pełny zrzut', () => {
  const next = structuredClone(button);
  delete next.props['parts.Spinner'];
  const r = figmaAnswer(button, next);
  assert.deepEqual(r.gone, [hashOf(button, 'parts.Spinner')]);
  assert.equal(mergeSnapshot(button, r).props['parts.Spinner'], undefined);
  assert.deepEqual(mergeSnapshot(null, figmaAnswer(null, button)), button);
  assert.equal(describeResult(null, figmaAnswer(null, button)).status, 'nowy');
});

test('szkic, komponent usunięty z Figmy i odłożony na drugie wywołanie', () => {
  assert.equal(describeResult(button, { draft: true }).draft, true);
  assert.equal(describeResult(button, { missing: true }).status, 'usunięty');
  assert.equal(describeResult(button, { later: true }).status, 'później');
});
