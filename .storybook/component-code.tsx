// Dane i blok Docs dla „Kod komponentu”: pełny plik komponentu i tabela „klasa → zmienna w Figmie → wartość”.
// Tę samą treść pokazuje zakładka obok „Design” (.storybook/manager.tsx), dostaje ją przez parameters.componentCode.
import { Source, useOf } from '@storybook/addon-docs/blocks';
import tokenMap from '../src/styles/generated/token-map.json';
import { tokenRows } from '../scripts/component-tokens.mjs';
import { TokenTable, nameFromTitle, type ComponentCode, type TokenRow } from './component-code-view';

export { nameFromTitle };

const files = import.meta.glob<string>(['../src/components/*/*.tsx', '!../src/components/*/*.stories.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Nazwa komponentu (Button) → kod i tokeny. Klucz to nazwa pliku, tak jak w tytule story „Components/Button”. */
export const componentCode: Record<string, ComponentCode> = Object.fromEntries(
  Object.entries(files).map(([path, source]) => {
    const name = path
      .split('/')
      .at(-1)!
      .replace(/\.tsx$/, '');
    return [name, { file: path.replace(/^\.\.\//, ''), source, rows: tokenRows(source, tokenMap) as TokenRow[] }];
  }),
);

/** Blok na stronie Docs: tabela tokenów i cały plik komponentu. */
export function ComponentCodeBlock() {
  const { preparedMeta } = useOf('meta', ['meta']);
  const code = componentCode[nameFromTitle(preparedMeta.title)];
  if (!code) return null;
  return (
    <>
      <h2 id="kod-komponentu">Kod komponentu</h2>
      <p>
        Tokeny użyte w <code>{code.file}</code>. Każda klasa pochodzi ze zmiennej Figmy, wartości są z bieżącego{' '}
        <code>tokens.json</code>.
      </p>
      <TokenTable rows={code.rows} />
      <Source code={code.source} language="tsx" dark />
    </>
  );
}
