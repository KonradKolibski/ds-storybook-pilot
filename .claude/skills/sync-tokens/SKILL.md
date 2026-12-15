---
name: sync-tokens
description: Podłączenie Tokens Studio do repo i droga tokenów z Figmy do kodu (import zmiennych, push na figma-sync, build, kontrola wyniku). Używaj, gdy ktoś podłącza Tokens Studio, robi push tokenów, pyta, dlaczego kolor lub odstęp się nie zmienił, albo gdy workflow „Figma sync – tokeny” jest czerwony.
---

# Tokeny: Figma → Tokens Studio → kod

Kolejność: zmienne w Figmie → import w Tokens Studio → push `tokens/tokens.json` na `figma-sync` → workflow „Figma sync – tokeny” buduje CSS → PR „Figma sync”.

## Zasady

- Figma jest źródłem prawdy. `tokens/tokens.json` zmienia tylko Tokens Studio, nie ręczna edycja.
- Token GitHub wpisuje człowiek, wyłącznie we wtyczce i w sekretach repo. Nigdy w czacie ani w pliku.
- Nazwy czyści `scripts/normalize-tokens.mjs`. Nie zmieniaj nazw w Tokens Studio, zmieniaj je w Figmie.

## Ustawienia wtyczki (Settings → Sync providers → Add new sync provider → GitHub)

| Pole | Wartość |
| --- | --- |
| Name | `ds-storybook-pilot` |
| Personal access token | fine-grained, tylko to repo, Contents i Pull requests: Read and write |
| Repository | `KonradKolibski/ds-storybook-pilot` |
| Branch | `figma-sync` |
| Token storage location | `tokens/tokens.json` |
| Base URL | puste |

Wtyczka otwiera się ekranem startowym: kliknij „New empty file”, a nie „Load example”. Przykładowe tokeny trafiłyby do repo. Gdy ktoś kliknie przykład: prawy przycisk na każdym zestawie → Delete.

Pierwsze podłączenie: gdy wtyczka proponuje pull, wybierz Cancel. Pull wczytałby stare zestawy `core`, `light`, `dark`.

## Każda zmiana tokenów

1. W Figmie: Tokens Studio → Styles & Variables → Import Variables. „Convert numbers to dimensions” włączone, „Use rem” wyłączone. W oknie mają być tylko zmiany, które zrobiono w Figmie. Potem „Import all”.
2. Push z opisem zmiany. Okno „Create Pull Request” zamknij, PR otwiera workflow.
3. Workflow „Figma sync – tokeny” ma być zielony.
4. W PR porównaj `src/styles/generated/tokens.css`: zmieniło się tylko to, co zmieniono w Figmie.

## Próba i cofanie

- Zmianę na próbę rób bez Publish biblioteki w Figmie i nie merguj jej PR.
- Cofaj w Figmie, nie w repo: przywróć alias (np. `theme/neutrals/200`), a nie kolor wpisany ręcznie. Potem import i push.
- Po cofnięciu `git diff origin/main origin/figma-sync -- tokens src/styles/generated` ma być pusty.

## Kontrola po stronie kodu

- Próba na dowolnym pliku, bez zmian w repo: `node scripts/build-tokens.mjs <plik.json> <katalog>`.
- `npm test` sprawdza reguły nazw.
- Zmienna albo klasa, która zniknęła, nie daje błędu buildu ani w paczce, ani w aplikacji. Dlatego CI uruchamia `node scripts/check-token-names.mjs`: porównuje nazwy w `tokens.css` i `theme.css` z `main` i zatrzymuje PR, gdy coś znika. Workflow tokenów wpisuje tę listę do PR.

## Usunięta albo przemianowana zmienna

1. Pomyłka: przywróć nazwę w Figmie, zrób import i push. CI zrobi się zielone.
2. Zmiana celowa: dodaj `.changeset/usuniete-tokeny.md` z `"@konradkolibski/ds-pilot": major` i listą „stara nazwa → nowa nazwa”. Usuń changeset `patch` od workflow. Major nie wchodzi w aplikacjach sam, developer zatwierdza go ręcznie.
3. Nigdy nie zmieniaj changesetu na major tylko po to, żeby CI było zielone, bez listy dla aplikacji.

## Odstępy a szerokości Tailwinda

- Odstępy z Figmy mają nazwy `3xs`–`10xl`, takie same jak szerokości Tailwinda (`max-w-xl` = 36rem). Bez ochrony `max-w-xl` brałby odstęp 24 px.
- `build-tokens.mjs` dopisuje do `theme.css` `--max-width-*` z wartościami Tailwinda dla każdej wspólnej nazwy. `gap-*`, `p-*`, `m-*`, `w-*`, `size-*` i `min-w-*` dalej biorą odstępy z Figmy, bo używają ich komponenty.
- W aplikacjach `max-w-xl` działa jak w zwykłym Tailwindzie. Pilnuje tego `scripts/tailwind-widths.test.mjs`, który kompiluje klasy prawdziwym Tailwindem.

## Gdy workflow jest czerwony

| Komunikat | Co zrobić |
| --- | --- |
| Stare zestawy są pomieszane z kolekcjami | Usuń w Tokens Studio wymienione zestawy i zrób push |
| brak przezroczystości | Import zgubił krycie koloru `alpha-…`. Porównaj wartość z Figmą |
| Referencja … wskazuje na token, którego nie ma | Nie wszystkie kolekcje są zaimportowane. Zaimportuj wszystkie |
| nieobsługiwane tryby | Kolekcja ma nowy tryb w Figmie. Skrypt zna tylko light i dark |

## Dziennik

| Data | Co umknęło albo zaskoczyło | Reguła |
| --- | --- | --- |
| 2026-12-14 | Nazwy ze spacjami i nawiasami dawały niepoprawny CSS bez błędu | Nazwy czyści skrypt, build przerywa się przy błędnym tokenie |
| 2026-12-14 | Pusty zestaw `global` z „New empty file” zatrzymałby build | Skrypt pomija puste zestawy, pilnuje tego `npm test` |
| 2026-12-14 | Pierwszy prawdziwy eksport (wtyczka 2.13.5, format W3C DTCG) przeszedł bez poprawek | Po imporcie w lewej kolumnie jest 8 kolekcji, a `shadcn colors` ma `shadcn` i `shadcn-dark`. Dopiero wtedy push |
| 2026-12-14 | Dokumentacja wtyczki ostrzega, że ponowny import tworzy nowe zestawy zamiast aktualizować stare | W wersji 2.13.5 aktualizuje poprawnie: zmiana i cofnięcie jednego koloru dały po jednej linii w kodzie. Po imporcie i tak sprawdź, czy kolekcje się nie podwoiły |
| 2026-12-15 | Usunięty token i `max-w-xl` = 24 px psuły aplikację po cichu, CI było zielone (issue #8) | Kontrola nazw w CI z wymogiem changesetu major, `--max-width-*` z wartościami Tailwinda. Obie rzeczy mają testy |
