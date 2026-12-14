// Pilnuje reguł z .claude/skills/storybook-stories/SKILL.md, które da się sprawdzić automatycznie.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const { components } = JSON.parse(read('figma-map.json'));

// Klasa stanu w kodzie komponentu → słowo, które musi być w nazwie któregoś story.
const STATES = { 'hover:': 'Hover', 'focus-visible:': 'Focus', 'disabled:': 'Disabled', 'aria-invalid:': 'Invalid' };

for (const { name, figmaNodeId, source, stories } of components) {
  test(`${name}: stories pokazują wszystkie stany`, () => {
    const code = read(source);
    const story = read(stories);
    const names = [...story.matchAll(/^export const (\w+): Story/gm)].map((m) => m[1]);

    for (const [className, word] of Object.entries(STATES)) {
      if (!code.includes(className)) continue;
      assert.ok(names.some((n) => n.includes(word)), `${stories}: brakuje story ze stanem ${word} (komponent ma klasy „${className}”)`);
    }
    assert.ok(names.includes('States'), `${stories}: brakuje story States z tabelą wszystkich stanów`);
    assert.ok(story.includes(`node-id=${figmaNodeId.replace(':', '-')}`), `${stories}: link do Figmy nie zgadza się z figma-map.json`);
  });
}
