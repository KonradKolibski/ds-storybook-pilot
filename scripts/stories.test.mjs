// Pilnuje reguł ze skilli storybook-stories i sync-component, które da się sprawdzić automatycznie.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const { components } = JSON.parse(read('figma-map.json'));

// Prop w typie komponentu → story, które musi go pokazać.
const PROPS = { variant: 'Variants', size: 'Sizes', leftIcon: 'WithIcon', rightIcon: 'WithIcon', loading: 'Loading' };

// Klasa stanu w kodzie komponentu → zapis, który musi być w story States.
const STATES = {
  'hover:': "pseudo: 'hover'",
  'focus-visible:': "pseudo: 'focus'",
  'disabled:': 'disabled: true',
  'aria-invalid:': "'aria-invalid': true",
};

for (const { name, figmaNodeId, source, stories } of components) {
  test(`${name}: komponent i stories spełniają reguły`, () => {
    const code = read(source);
    const story = read(stories);
    const exported = new Map(
      story.split(/^(?=export const \w+: Story)/m).slice(1).map((block) => [block.match(/^export const (\w+)/)[1], block]),
    );
    const need = (storyName, why) => assert.ok(exported.has(storyName), `${stories}: brakuje story ${storyName} (${why})`);

    need('Default', 'podstawowy widok z panelem Controls');
    need('States', 'tabela wszystkich stanów');
    for (const [prop, storyName] of Object.entries(PROPS)) {
      if (new RegExp(`^  ${prop}\\?:`, 'm').test(code)) need(storyName, `komponent ma prop „${prop}”`);
    }
    const states = exported.get('States');
    assert.ok(states.includes('statesParameters'), `${stories}: States bez statesParameters nie pokaże Hover i Focus`);
    for (const [className, text] of Object.entries(STATES)) {
      if (code.includes(className)) assert.ok(states.includes(text), `${stories}: w States brakuje „${text}” (komponent ma klasy „${className}”)`);
    }
    if (/hover:|<button|type="(checkbox|radio)"/.test(code)) {
      assert.match(code, /(?<![\w:-])cursor-pointer/, `${source}: element interaktywny nie ma klasy cursor-pointer`);
    }
    assert.ok(story.includes(`node-id=${figmaNodeId.replace(':', '-')}`), `${stories}: link do Figmy nie zgadza się z figma-map.json`);
  });
}
