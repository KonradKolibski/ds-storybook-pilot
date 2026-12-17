// Pilnuje reguł ze skilli storybook-stories i sync-design-system, które da się sprawdzić automatycznie.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const { components } = JSON.parse(read('figma-map.json'));

// Prop w typie komponentu → story, które musi go pokazać.
const PROPS = { variant: 'Variants', size: 'Sizes', leftIcon: 'WithIcon', rightIcon: 'WithIcon', loading: 'Loading' };

// Stories, które może mieć komponent, w tej kolejności (strona Docs tworzy się sama).
const ORDER = ['Default', 'Variants', 'Sizes', 'States', 'WithIcon', 'Loading'];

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
    // Ten sam układ w każdym komponencie (skill storybook-stories). Wyjątek opisuje komentarz „/** Dodatkowe story: … */”.
    const extra = new Set([...story.matchAll(/\/\*\* Dodatkowe story:(?:(?!\*\/)[\s\S])*\*\/\nexport const (\w+)/g)].map((m) => m[1]));
    const names = [...exported.keys()].filter((n) => !extra.has(n));
    for (const n of names) {
      assert.ok(ORDER.includes(n), `${stories}: story ${n} jest spoza układu ${ORDER.join(', ')}. Stan pokaż w States, wariant w Variants, przykład użycia w opisie nad meta`);
    }
    const positions = names.map((n) => ORDER.indexOf(n));
    assert.deepEqual(positions, [...positions].sort((x, y) => x - y), `${stories}: kolejność stories inna niż ${ORDER.join(', ')}`);
    for (const [prop, storyName] of Object.entries(PROPS)) {
      if (new RegExp(`^  ${prop}\\?:`, 'm').test(code)) need(storyName, `komponent ma prop „${prop}”`);
    }
    // Story z własnym render pokazuje w zakładce Code pomocniczy kod, chyba że ma codeExample.
    for (const [storyName, block] of exported) {
      if (block.includes('render:')) assert.ok(block.includes('codeExample('), `${stories}: ${storyName} nie ma codeExample`);
    }
    const helpers = [...story.matchAll(/import \{([^}]+)\} from '\.\.\//g)].flatMap((m) => m[1].split(',').map((n) => n.trim()));
    for (const helper of helpers) {
      assert.ok(!story.includes(`<${helper}`), `${stories}: <${helper} /> trafi do importu z paczki w zakładce Code`);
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
    const design = story.match(/design: \{ type: 'figma', url: '([^']+)' \}/);
    assert.ok(design, `${stories}: brak parameters.design (zakładka Design z podglądem Figmy)`);
    assert.ok(design[1].endsWith(`node-id=${figmaNodeId.replace(':', '-')}`), `${stories}: zakładka Design wskazuje inny node niż figma-map.json`);
  });
}
