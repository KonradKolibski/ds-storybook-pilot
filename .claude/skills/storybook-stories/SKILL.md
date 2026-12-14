---
name: storybook-stories
description: Reguły pisania stories dla komponentów design systemu, z listą kontrolną stanów (Hover, Focus, Disabled, Invalid), wariantów, rozmiarów i trybu dark. Używaj zawsze, gdy dodajesz albo zmieniasz komponent lub plik *.stories.tsx, także w trakcie /sync-component, oraz gdy ktoś mówi, że w Storybooku czegoś brakuje.
---

# Stories komponentu

Cel: designer widzi w Storybooku każdy wariant i każdy stan z Figmy bez klikania, najeżdżania i klawisza Tab.

## Kroki

1. **Spisz z Figmy wszystkie właściwości zestawu** (`get_metadata`): warianty, rozmiary, stany, ikony, loading. To jest lista stories do zrobienia.
2. **Napisz stories** według listy kontrolnej poniżej. Wzór: `src/components/Button/Button.stories.tsx`.
3. **Uruchom `npm test`.** Test `scripts/stories.test.mjs` porównuje stany w kodzie komponentu ze stories.
4. **Obejrzyj `States`** w przeglądarce, w light i dark, obok zrzutu z Figmy.
5. **Porównaj listę z kroku 1 ze stories.** Czego świadomie nie ma, wypisz w PR.

## Lista kontrolna

- [ ] Jedno story na każdy wariant (`Primary`, `Outline`…), nazwy jak w Figmie.
- [ ] Jedno story na każdy rozmiar, a przy kilku wariantach także tabela `Sizes`.
- [ ] Jedno story na każdy stan: `Hover`, `Focus`, `Disabled`, `Invalid`, `Checked`.
- [ ] Połączenia stanów, które są w Figmie: np. `InvalidFocus`, `CheckedDisabled`.
- [ ] Ikony i loading: `LeftIcon`, `RightIcon`, `WithSpinner`.
- [ ] `States`: podpisana tabela wariant × stan. Każdy komponent ją ma.
- [ ] `parameters.design.url` z tym samym node'em co `figma-map.json`.
- [ ] Kontrolka bez widocznego tekstu ma `aria-label`.

## Jak pokazać Hover i Focus

Stany włącza na stałe `storybook-addon-pseudo-states`. Nie dodawaj do komponentu propsów typu `state="hover"`.

Pojedyncze story:

```tsx
export const Focus: Story = { parameters: { pseudo: { focusVisible: true } } };
```

Tabela stanów:

```tsx
import { StateTable, statesParameters } from '../StateTable';

export const States: Story = {
  parameters: statesParameters, // bez tego kolumny z `pseudo` wyglądają jak Default
  render: (args) => (
    <StateTable
      rows={variants}
      states={[
        { name: 'Default' },
        { name: 'Hover', pseudo: 'hover' },
        { name: 'Focus', pseudo: 'focus' },
        { name: 'Disabled', props: { disabled: true } },
      ]}
    >
      {(variant, props) => <Button {...args} {...props} variant={variant} />}
    </StateTable>
  ),
};
```

W komponencie focus stylujemy przez `focus-visible:`, więc w stories jest `focusVisible`, a nie `focus`.

## Dopisywanie reguł

Gdy w Storybooku czegoś zabrakło albo coś było nieczytelne:

1. Popraw stories.
2. Dopisz regułę do listy kontrolnej.
3. Jeśli da się ją sprawdzić automatycznie, dodaj ją do `scripts/stories.test.mjs`.
4. Dopisz wiersz poniżej.

| Data | Co umknęło | Reguła |
| --- | --- | --- |
| 2026-12-14 | Hover i Focus były widoczne dopiero po najechaniu albo po Tab | Osobne story na każdy stan i tabela `States` |
| 2026-12-14 | Zestawienie `Matrix` nie miało podpisów, nie było wiadomo, co jest czym | Zestawienia tylko przez `StateTable` z nazwami wierszy i kolumn |
