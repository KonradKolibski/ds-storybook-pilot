import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasMajorChangeset, removedNames } from './check-token-names.mjs';

test('znikające nazwy tokenów są wykrywane, nowe i zmienione wartości nie', () => {
  const before = ':root {\n  --ds-color-muted: #eee;\n  --ds-color-primary: #000;\n}\n';
  const after = ':root {\n  --ds-color-primary: #111;\n  --ds-color-new: #fff;\n}\n';
  assert.deepEqual(removedNames(before, after), ['--ds-color-muted']);
  assert.deepEqual(removedNames(before, before), []);
});

test('changeset major zezwala na usunięcie nazwy, patch i minor nie', () => {
  assert.ok(hasMajorChangeset(['---\n"@konradkolibski/ds-pilot": major\n---\n\nOpis.\n']));
  assert.ok(!hasMajorChangeset(['---\n"@konradkolibski/ds-pilot": patch\n---\n', '---\n"@konradkolibski/ds-pilot": minor\n---\n']));
});
