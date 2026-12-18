// Pilnuje sekcji „Poziom trudności” ze skilla sync-design-system.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LEVELS, behaviorTestPath, needsReview, prProblems, sectionBody } from './component-level.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const { components } = JSON.parse(read('figma-map.json'));
const { scripts } = JSON.parse(read('package.json'));

test('każdy komponent w figma-map.json ma poziom trudności', () => {
  for (const c of components) {
    assert.ok(
      LEVELS.includes(c.poziom),
      `figma-map.json: ${c.name} ma poziom „${c.poziom}”, a powinien jeden z: ${LEVELS.join(', ')}`,
    );
  }
});

test('komponent średni i trudny ma test zachowania, który uruchamia npm test', () => {
  for (const c of components.filter(needsReview)) {
    const file = behaviorTestPath(c);
    assert.ok(
      existsSync(new URL(`../${file}`, import.meta.url)),
      `${c.name} (${c.poziom}): brakuje testu zachowania ${file}`,
    );
    assert.match(
      scripts.test,
      /vitest/,
      `${c.name} (${c.poziom}): npm test nie uruchamia Vitest, więc ${file} by się nie wykonał`,
    );
  }
});

const dialog = { name: 'Dialog', poziom: 'trudny', source: 'src/components/Dialog/Dialog.tsx' };
const button = { name: 'Button', poziom: 'łatwy', source: 'src/components/Button/Button.tsx' };
const full =
  '## Pytania o zachowanie\n\n1. Escape zamyka. Zostawić?\n\n## Do sprawdzenia przez programistę\n\n- `Dialog.tsx:12` fokus po zamknięciu\n';

test('PR z komponentem łatwym nie potrzebuje sekcji', () => {
  assert.deepEqual(prProblems([button, dialog], ['src/components/Button/Button.tsx'], ''), []);
});

test('PR z komponentem trudnym bez sekcji jest blokowany', () => {
  const problems = prProblems([dialog], ['src/components/Dialog/Dialog.tsx'], 'opis');
  assert.equal(problems.length, 2);
  assert.match(problems[0], /Pytania o zachowanie.*Dialog \(trudny\)/);
});

test('pusta sekcja albo sam komentarz z szablonu się nie liczy', () => {
  const body = '## Pytania o zachowanie\n<!-- - przykład -->\n\n## Do sprawdzenia przez programistę\n- plik:1 coś\n';
  const problems = prProblems([dialog], ['src/components/Dialog/Dialog.test.tsx'], body);
  assert.deepEqual(problems.length, 1);
  assert.match(problems[0], /nie ma żadnego punktu/);
});

test('PR z obiema sekcjami przechodzi, także z przekreślonym pytaniem', () => {
  assert.deepEqual(prProblems([dialog], ['src/components/Dialog/Dialog.tsx'], full), []);
  assert.deepEqual(
    prProblems([dialog], ['src/components/Dialog/Dialog.tsx'], full.replace('1. Escape', '1. ~~Escape')),
    [],
  );
});

test('sectionBody kończy sekcję na następnym nagłówku', () => {
  assert.equal(sectionBody(full, 'Pytania o zachowanie').trim(), '1. Escape zamyka. Zostawić?');
  assert.equal(sectionBody(full, 'Brak'), null);
});
