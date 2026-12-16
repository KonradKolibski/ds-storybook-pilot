---
name: sync-component
description: Synchronizuje komponenty design systemu z Figmy do kodu (React + Tailwind v4) i Storybooka, a potem dopisuje zmiany do PR „Figma sync” na branchu figma-sync. Przyjmuje link do komponentu, kilka linków albo link do całej strony Figmy. Używaj, gdy developer DS wklei link z issue „Zmieniono: …”, link do strony z komponentami albo napisze /sync-component <link>.
argument-hint: <link do komponentu albo strony w Figmie> [kolejne linki] [#numer issue]
---

# /sync-component

Wejście: `$ARGUMENTS` = jeden albo kilka linków do Figmy (zestaw wariantów, komponent, ramka, sekcja albo cała strona), opcjonalnie numer issue (`#12`).
Wynik: komponent, story i changeset zaktualizowane, commit na `figma-sync`, PR „Figma sync” otwarty albo uzupełniony.

## Zasady, których nie łamiesz

- Figma jest źródłem prawdy. Przepływ jest jednokierunkowy: niczego nie zapisujesz w Figmie.
- Style tylko z tokenów: klasy Tailwinda z `src/styles/generated/theme.css` (np. `bg-primary`, `px-lg`, `rounded-md`). Zero wartości arbitralnych (`bg-[#…]`, `p-[12px]`) i zero `style={{…}}` z kolorami lub px. Lint to blokuje.
- Jeśli w Figmie jest wartość bez tokenu (np. kolor spoza zmiennych), nie wymyślaj tokenu: wypisz to w PR jako pytanie do designera.
- Nie edytuj `tokens/tokens.json` ani `src/styles/generated/*`. Tokeny przychodzą wyłącznie z Tokens Studio (ścieżka A).
- Nie usuwaj ani nie zmieniaj nazw istniejących propsów, chyba że Figma je usunęła. Wtedy to zmiana major.

## Kroki

1. **Linki i plan.** Z każdego linku wyciągnij `fileKey` i `nodeId` (`node-id=272-27980` → `272:27980`). Bez linku: poproś o niego i zakończ.
   - Link nie musi pochodzić z issue. Komponent opublikowany wcześniej, którego nie ma w kodzie, synchronizujesz tak samo: designer kopiuje link (Copy link to selection), bez nowego Publish i bez numeru issue. To nowy komponent (krok 5) i changeset minor.
   - Dla każdego linku uruchom `scripts/figma-page-components.js` przez `use_figma` (tylko odczyt, `__NODE_ID__` = node z linku). Link do zestawu wariantów da jeden komponent, link do strony, sekcji albo ramki da wszystkie komponenty główne w środku. Instancji skrypt nie zwraca, więc przykłady zbudowane z instancji odpadają same.
   - Połącz wyniki w jeden plik JSON i uruchom `node scripts/figma-plan.mjs <plik>`. Dzieli listę na: „sprawdzę” (są w `figma-map.json`), „utworzę” (nowe), „pominięte” (nazwa od `.` albo `_` = prywatne; ramka lub sekcja „Examples”, „Usage”, „Docs”, „Przykłady” = przykłady) i „na następny raz” (ponad limit 5 na uruchomienie, z gotową komendą).
   - Gdy plan ma więcej niż jeden komponent albo cokolwiek pominiętego: pokaż go designerowi i poczekaj na potwierdzenie. Designer może dopisać „bez X” albo „dodaj też X”. Przy jednym komponencie z linku do zestawu idź dalej bez pytania.
   - Kroki 3–9 wykonaj dla każdego komponentu z planu po kolei, każdy kończąc osobnym commitem (krok 10). Komponent z „sprawdzę”, dla którego diff w kroku 4 jest pusty, pomiń bez commita i wypisz w raporcie jako „bez zmian”.

2. **Branch.** `git fetch origin`. Jeśli istnieje `origin/figma-sync`: `git checkout figma-sync && git pull --ff-only`, a potem `git merge --ff-only origin/main` (po merge'u poprzedniego PR branch jest za `main`; jeśli się nie da, zwykły `git merge origin/main`). Jeśli nie: `git checkout -b figma-sync origin/main`. Przy niezacommitowanych zmianach w drzewie: zatrzymaj się i zapytaj.

3. **Odczyt z Figmy (MCP).**
   - Znajdź serwer Figma MCP z dostępem do pliku: `create_session` z `fileKey`. Przy błędzie dostępu sprawdź inne serwery Figma, a gdy żaden nie działa: `whoami` i powiedz użytkownikowi, które konto trzeba podłączyć.
   - Załaduj skill `figma:figma-design-to-code`, potem `get_design_context` dla `nodeId` (to jest REFERENCJA, nie kod do wklejenia).
   - `get_metadata` (lista wariantów i ich właściwości), `get_variable_defs` (użyte zmienne), `get_screenshot` (do porównania wizualnego).

4. **Co się zmieniło (sam, bez pytania designera).** Designer nie opisuje zmian wartość po wartości: listę daje porównanie ze zrzutem.
   - Uruchom `scripts/figma-snapshot.js` przez `use_figma` (tylko odczyt), podmieniając `__NODE_ID__` na node zestawu. Wynik zapisz do pliku tymczasowego.
   - `node scripts/figma-diff.mjs figma-snapshots/<Nazwa>.json <plik tymczasowy>` wypisuje zmiany, np. `rad: "radius-lg" → "radius-xl" (wszystkie Size=Large)`. Tę listę synchronizujesz w kodzie i wklejasz do PR.
   - Brak zrzutu (nowy komponent) albo pusta lista przy zgłoszonej zmianie: porównaj wszystkie warianty z kodem, nie tylko jeden. Nigdy nie pytaj designera, co zmienił.
   - Niespójności między wariantami tego samego rozmiaru lub stanu (np. jeden rozmiar bez podkreślenia) nie przenoś do kodu: wypisz je w PR jako pytania do designera.
   - Na koniec nadpisz `figma-snapshots/<Nazwa>.json` nowym zrzutem (`npx prettier --write`) i dodaj go do commita.

5. **Mapa.** W `figma-map.json` znajdź wpis po `figmaNodeId`, a jeśli go brak, po nazwie.
   - Brak wpisu = nowy komponent: utwórz `src/components/<Nazwa>/<Nazwa>.tsx` i `<Nazwa>.stories.tsx`, dodaj eksport w `src/index.ts` i wpis w `figma-map.json` (`figmaNodeId`, `source`, `stories`).
   - Uzupełnij puste `figmaNodeId` w istniejącym wpisie.

6. **Komponent.** Właściwości wariantów z Figmy (np. `Size=Small, State=Default`) mapuj na propsy (`size: 'sm' | 'md'`). Stany interakcji (hover, focus, disabled) odwzoruj klasami Tailwinda, nie osobnymi propsami. Element interaktywny (przycisk, link, checkbox, przełącznik) zawsze ma `cursor-pointer`: Figma tego nie pokazuje, a przeglądarka domyślnie daje na przycisku strzałkę. Pilnuje tego `npm test`. Zachowaj istniejące API.

7. **Story.** Załaduj skill `storybook-stories` i trzymaj się jego układu i listy kontrolnej: Default, Variants, Sizes, States, WithIcon, Loading, strona Docs, light i dark.

8. **Changeset.** Plik `.changeset/sync-<nazwa-kebab>.md` (nadpisz, jeśli istnieje):
   - `patch`: zmiana wyglądu bez zmiany API,
   - `minor`: nowy komponent, wariant albo prop,
   - `major`: usunięty lub przemianowany prop albo wariant.
   Treść: jedno zdanie po polsku, co się zmieniło.

9. **Sprawdzenie.** `npm test`, `npm run lint`, `npm run typecheck`, `npm run build-storybook`. Napraw błędy. Porównaj zrzut z Figmy ze story: uruchom `npm run dev` i obejrzyj story w przeglądarce, jeśli masz narzędzie do zrzutów. Różnice, których nie da się usunąć tokenami, wypisz w PR.
   - Publiczny Storybook pokazuje tylko `main`, więc przed merge'em zmianę widać wyłącznie lokalnie.

10. **Commit i PR.**
   - `git add` tylko zmienione pliki komponentu, story, `src/index.ts`, `figma-map.json`, `figma-snapshots/<Nazwa>.json` i changeset.
   - Commit: `feat(ds): sync <Nazwa> z Figmy`. `git push origin figma-sync`.
   - `gh pr list --head figma-sync --base main --state open --json number`. Brak PR: `gh pr create --base main --head figma-sync --title "Figma sync" --body-file .github/pull_request_template.md`. Jest PR: `gh pr comment` z podsumowaniem.
   - Jeśli podano numer issue: dopisz do opisu PR `Closes #<numer>` (`gh pr edit --body` z dotychczasową treścią + ta linia).

11. **Raport dla użytkownika** (krótko, po polsku): co zmieniło się w komponencie, typ changesetu, link do PR, lista pytań do designera (wartości bez tokenów, niejasne warianty).
    Raport kończy się zawsze tym samym krokiem: przed merge'em uruchom `npm run dev` na `figma-sync` i porównaj story z Figmą w zakładce Design (kolory z tokenów i zmieniony komponent). Merge dopiero, gdy się zgadza.

## Dopisywanie reguł

| Data | Co umknęło | Reguła |
| --- | --- | --- |
| 2026-12-15 | Agent zapytał designera, co zmienił w Buttonie (144 warianty) | Krok 4: zrzut `figma-snapshots/` i `figma-diff.mjs` same wypisują zmiany |
| 2026-12-16 | Designer szukał nowych kolorów na publicznym Storybooku przed merge'em | Krok 11: raport każe sprawdzić `npm run dev` przed merge'em |
| 2026-12-16 | Nie było opisane, co zrobić z komponentem opublikowanym przed podłączeniem webhooka | Krok 1: link prosto z Figmy, bez issue i bez nowego Publish |
| 2026-12-16 | Kilka komponentów z jednej strony wymagało osobnych komend i linków | Krok 1: link do strony albo kilka linków, plan z `figma-plan.mjs`, limit 5 na uruchomienie |
