import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { classesIn, tokenFor, tokenRows } from './component-tokens.mjs';

const map = JSON.parse(fs.readFileSync('src/styles/generated/token-map.json', 'utf8'));
// Komponenty z Figmy (figma-map.json). Spinner to pomocniczy element bez stories i bez tokenów.
const components = JSON.parse(fs.readFileSync('figma-map.json', 'utf8')).components.map((c) => c.source);

test('mapa tokenów: każda zmienna Tailwinda ma nazwę z Figmy i wartości light i dark', () => {
  const entries = Object.entries(map);
  assert.ok(entries.length > 100);
  for (const [name, t] of entries) {
    assert.ok(t.figma, `${name}: brak nazwy zmiennej w Figmie`);
    assert.ok(t.light && t.dark, `${name}: brak wartości light albo dark`);
  }
});

test('klasa z wariantem i krycie trafiają do tokenu, klasy bez tokenu nie', () => {
  assert.deepEqual(tokenFor('hover:bg-primary/90', map), { utility: 'bg-primary/90', variable: '--color-primary' });
  assert.equal(tokenFor('peer-checked:inset-ring-primary', map).variable, '--color-primary');
  assert.equal(tokenFor('text-small', map).variable, '--text-small');
  assert.equal(tokenFor('rounded-md', map).variable, '--radius-md');
  assert.equal(tokenFor('-translate-1/2', map), null);
  assert.equal(tokenFor('opacity-50', map), null);
  assert.deepEqual(classesIn("// bg-card\nimport x from 'bg-primary';\nconst a = 'gap-md px-sm';"), [
    'gap-md',
    'px-sm',
  ]);
});

test('Button: tabela pokazuje zmienne z Figmy dla gap, radius i koloru', () => {
  const rows = tokenRows(fs.readFileSync('src/components/Button/Button.tsx', 'utf8'), map);
  const by = (cls) => rows.find((r) => r.classes.includes(cls));
  assert.equal(by('gap-md').figma, 'spacing / md');
  // Bieżący radius Buttona zmienia się z Figmą, więc test szuka dowolnej klasy rounded-*.
  const radius = rows.find((r) => r.classes.some((c) => c.startsWith('rounded-')));
  assert.match(radius.figma, /^border radii \/ radius-/);
  assert.equal(by('bg-primary').figma, 'shadcn colors/general/primary');
});

for (const source of components) {
  test(`${source}: zakładka „Kod komponentu” ma tokeny`, () => {
    const rows = tokenRows(fs.readFileSync(source, 'utf8'), map);
    assert.ok(rows.length > 0, `${source}: żadna klasa nie pochodzi z tokenu`);
  });
}
