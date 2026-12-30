import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { describePlan, planComponents } from './figma-plan.mjs';

const map = JSON.parse(fs.readFileSync('figma-map.json', 'utf8'));

// Prawdziwa strona „Button & Icon Button” z Figmy (16.12.2026).
const page = [
  { id: '1953:29720', name: 'Button - Nova', type: 'COMPONENT_SET', key: '1277066882a89ce46809f00021476b8809b3a425', path: ['Button - Nova', 'Component', '❖ Button — Obra Autodocs'] },
  { id: '1953:30428', name: 'Icon Button - Nova', type: 'COMPONENT_SET', key: 'c09f57746c43c4069ff6fb731a9318c2a2445b74', path: ['Icon Button - Nova', 'Component', '❖ Icon Button — Obra Autodocs'] },
];

test('strona Button & Icon Button: Button do sprawdzenia diffem, Icon Button do utworzenia', () => {
  const plan = planComponents(page, map);
  assert.deepEqual(plan.now.map((c) => `${c.action} ${c.name}`), ['sprawdzę Button - Nova', 'utworzę Icon Button - Nova']);
  assert.equal(plan.skipped.length, 0, '„Autodocs” w nazwie ramki to nie przykład');
  const text = describePlan(plan, 'F');
  assert.match(text, /Utworzę \(nowy komponent, changeset minor\):\n- Icon Button - Nova/);
});

test('pomija komponenty prywatne i przykłady, ale nie instancje (tych lista nie zawiera)', () => {
  const plan = planComponents(
    [
      { id: '1:1', name: '_Icon slot', type: 'COMPONENT', path: ['Parts'] },
      { id: '1:2', name: '.Base', type: 'COMPONENT', path: [] },
      { id: '1:3', name: 'Card', type: 'COMPONENT', path: ['Examples'] },
      { id: '1:4', name: 'Hero', type: 'COMPONENT', path: ['Przykłady użycia'] },
      { id: '1:5', name: 'Alert', type: 'COMPONENT_SET', path: ['Components'] },
    ],
    map,
  );
  assert.deepEqual(plan.skipped.map((c) => `${c.name}: ${c.reason}`), ['_Icon slot: prywatny', '.Base: prywatny', 'Card: przykłady', 'Hero: przykłady']);
  assert.deepEqual(plan.now.map((c) => c.name), ['Alert']);
});

test('sprawdzanie znanych komponentów nie zużywa limitu nowych', () => {
  const known = map.components.map((c) => ({ id: c.figmaNodeId, name: c.name, type: 'COMPONENT_SET', path: [] }));
  const fresh = Array.from({ length: 6 }, (_, i) => ({ id: `9:${i}`, name: `Nowy ${i}`, type: 'COMPONENT_SET', path: [] }));
  const plan = planComponents([...fresh, ...known], map);
  assert.equal(plan.now.length, known.length + 5);
  assert.equal(plan.later.length, 1);
});

test('limit 5 nowych na uruchomienie, reszta jako gotowa komenda', () => {
  const many = Array.from({ length: 8 }, (_, i) => ({ id: `9:${i}`, name: `Nowy ${i}`, type: 'COMPONENT_SET', path: [] }));
  const plan = planComponents(many, map);
  assert.equal(plan.now.length, 5);
  assert.equal(plan.later.length, 3);
  assert.match(describePlan(plan, 'F'), /\/sync-design-system https:\/\/www\.figma\.com\/design\/F\/\?node-id=9-5 .*node-id=9-6 .*node-id=9-7$/m);
});
