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
- Zmienna, która zniknęła z `tokens.css`, a jest użyta w komponencie, nie daje błędu buildu. Sprawdź usunięte linie w diffie.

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
