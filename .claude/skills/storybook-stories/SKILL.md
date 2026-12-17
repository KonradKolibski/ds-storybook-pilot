---
name: storybook-stories
description: Reguły pisania stories dla komponentów design systemu, z listą kontrolną stanów (Hover, Focus, Disabled, Invalid), wariantów, rozmiarów i trybu dark. Używaj zawsze, gdy dodajesz albo zmieniasz komponent lub plik *.stories.tsx, także w trakcie /sync-design-system, oraz gdy ktoś mówi, że w Storybooku czegoś brakuje.
---

# Stories komponentu

Cel: designer widzi w Storybooku każdy wariant i każdy stan z Figmy bez klikania, najeżdżania i klawisza Tab.

## Układ

Jedno story odpowiada na jedno pytanie. Warianty, rozmiary i stany nie mają osobnych pozycji na liście.
Każdy komponent ma te stories, w tej kolejności, jeśli dana rzecz go dotyczy:

| Story | Co pokazuje | Kiedy |
| --- | --- | --- |
| Docs | opis, przykłady, lista propsów | zawsze, tworzy się samo |
| `Default` | jeden komponent z panelem Controls | zawsze |
| `Variants` | wszystkie warianty, podpisane nazwą wariantu | jest prop `variant` albo inna właściwość wariantu z Figmy poza stanem i rozmiarem (np. `layout`, `flipped`) |
| `Sizes` | tabela rozmiarów | jest prop `size` |
| `States` | tabela stanów: Hover, Focus, Invalid, Disabled i ich połączenia | zawsze |
| `WithIcon` | ikona z lewej i z prawej | są propsy ikon |
| `Loading` | spinner | jest prop `loading` |

Inne nazwy nie wchodzą: stan idzie do `States`, wariant do `Variants`, a przykład użycia (np. kilka opcji w `<fieldset>`) do opisu nad `meta`, w bloku ```` ```tsx ````.
Wyjątek tylko dla czegoś, czego tabela nie obejmuje (np. otwarte menu), z komentarzem `/** Dodatkowe story: dlaczego */` nad story. Nazwy i kolejność sprawdza `npm test`.

## Kroki

1. **Spisz z Figmy wszystkie właściwości zestawu** (`get_metadata`): warianty, rozmiary, stany i ich połączenia, ikony, loading.
2. **Napisz stories** według układu. Wzór: `src/components/Button/Button.stories.tsx`.
3. **Uruchom `npm test`.** `scripts/stories.test.mjs` sprawdza układ i kolejność stories oraz porównuje propsy i stany w kodzie komponentu ze stories.
4. **Obejrzyj Docs i `States`** w przeglądarce, w light i dark, obok zrzutu z Figmy.
5. **Porównaj listę z kroku 1 ze stories.** Czego świadomie nie ma, wypisz w PR.

## Lista kontrolna

- [ ] Każda wartość wariantu, rozmiaru i stanu z Figmy jest widoczna w którymś story.
- [ ] Połączenia stanów z Figmy są w `States` (np. Invalid + Focus, Checked + Disabled).
- [ ] Zestawienia mają podpisy: `stateTable` albo nazwa wariantu jako treść.
- [ ] Nad `meta` jest komentarz `/** … */`: jedno zdanie, do czego służy komponent, i link do node'a w Figmie z `figma-map.json`. To jest opis na stronie Docs.
- [ ] Propsy, których nazwa nie wystarcza, mają komentarz `/** … */` w typie. Trafia on do tabeli w Docs.
- [ ] `args` w `meta` ustawia domyślne wartości propsów, żeby panel Controls od razu je pokazywał.
- [ ] `meta` ma `parameters: { design: { type: 'figma', url: '…?node-id=<node z figma-map.json>' } }`. Daje zakładkę Design z podglądem komponentu z Figmy obok wersji z kodu.
- [ ] Kontrolka bez widocznego tekstu ma `aria-label`.
- [ ] Zakładka Code w każdym story pokazuje kod, który można wkleić do aplikacji.

## Jak pokazać Hover i Focus

Stany włącza na stałe `storybook-addon-pseudo-states`. Nie dodawaj do komponentu propsów typu `state="hover"`.

```tsx
import { codeExample, stateTable, statesParameters } from '../storyKit';

export const States: Story = {
  parameters: {
    ...statesParameters, // bez tego kolumny z `pseudo` wyglądają jak Default
    ...codeExample('<Button disabled>Label</Button>'),
  },
  render: (args) =>
    stateTable({
      rows: variants,
      states: [
        { name: 'Default' },
        { name: 'Hover', pseudo: 'hover' },
        { name: 'Focus', pseudo: 'focus' },
        { name: 'Disabled', props: { disabled: true } },
      ],
      render: (variant, props) => <Button {...args} {...props} variant={variant} />,
    }),
};
```

W komponencie focus stylujemy przez `focus-visible:`, nie `focus:`. Tabela pokazuje tylko wygląd. Działanie klawisza Tab sprawdź na story `Default`.

## Zakładka Code

Developer kopiuje z niej kod do aplikacji, więc ma działać po wklejeniu.

- Story z własnym `render` (Variants, Sizes, States, WithIcon) dostaje `codeExample(...)` z prostym przykładem. Bez tego Code pokazuje pomocniczy kod ze stories.
- Rzeczy pomocnicze trzymaj w `src/components/storyKit.tsx`, z małej litery, i wywołuj jak funkcje. Storybook dopisuje import z paczki dla każdego komponentu użytego w pliku jako `<Tag />`, a pomocniczych w paczce nie ma.

## Dopisywanie reguł

Gdy w Storybooku czegoś zabrakło albo coś było nieczytelne:

1. Popraw stories.
2. Dopisz regułę do listy kontrolnej.
3. Jeśli da się ją sprawdzić automatycznie, dodaj ją do `scripts/stories.test.mjs`.
4. Dopisz wiersz poniżej.

| Data | Co umknęło | Reguła |
| --- | --- | --- |
| 2026-12-14 | Hover i Focus były widoczne dopiero po najechaniu albo po Tab | Wszystkie stany są w tabeli `States` |
| 2026-12-14 | Zestawienie `Matrix` nie miało podpisów, nie było wiadomo, co jest czym | Zestawienia tylko przez `stateTable` z nazwami wierszy i kolumn |
| 2026-12-14 | Osobne story na każdy wariant i stan dało 20 pozycji dla samego Buttona | Układ powyżej: jedno story na pytanie, plus strona Docs |
| 2026-12-14 | Podgląd na stronie Docs miał białe tło w trybie dark | Tło podglądu z tokenów w `.storybook/preview.css`, Docs sprawdzamy też w dark |
| 2026-12-14 | Zakładka Code importowała z paczki pomocnicze komponenty, których tam nie ma | Sekcja „Zakładka Code”, pilnuje tego `npm test` |
| 2026-12-16 | Nie dało się porównać story z Figmą bez przełączania okien | Zakładka Design (`@storybook/addon-designs`), pilnuje tego `npm test` |
| 2026-12-17 | Radio, RadioGroup i RichRadioContainer dostały własne stories (Checked, Group, Layouts…) zamiast układu Buttona | Tylko nazwy z tabeli układu, w tej kolejności, pilnuje tego `npm test` |
