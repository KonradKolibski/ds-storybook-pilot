---
name: tokeny
description: Droga tokenów z Figmy do kodu: zmienne Figmy czytane przez /sync-design-system (bez Tokens Studio), build CSS, kontrola usuniętych nazw. Używaj, gdy ktoś pyta, dlaczego kolor lub odstęp się nie zmienił, gdy znika token, gdy workflow „Figma sync – tokeny” jest czerwony albo gdy zmienia się format tokens/tokens.json.
---

# Tokeny: zmienne Figmy → kod

Kolejność: designer zmienia zmienne w Figmie i robi Publish → issue „Zmieniono: tokeny” → `/sync-design-system tokeny` (albo dowolne `/sync-design-system`, które zawsze zaczyna od tokenów) → `tokens/tokens.json`, `npm run tokens` → PR „Figma sync”.

Tokens Studio nie jest już potrzebne (od 17.12.2026). Plik `tokens/tokens.json` ma dalej jego format, więc build się nie zmienił.

## Zasady

- Figma jest źródłem prawdy. `tokens/tokens.json` zmienia tylko `node scripts/figma-tokens.mjs apply`, nie ręczna edycja.
- Nazwy czyści `scripts/normalize-tokens.mjs`. Nie zmieniaj nazw w repo, zmieniaj je w Figmie.

## Jak agent czyta zmienne

1. `node scripts/figma-tokens.mjs script` wypisuje kod dla `use_figma`: `scripts/figma-variables.js` z odciskami (hashami) obecnego `tokens.json`. Cały plik ma ok. 110 KB, więc z Figmy wracają tylko różnice. Tokeny są podzielone na 128 koszyków i odcisk ma cały koszyk, dlatego skrypt ma ok. 4 tys. znaków, a nie 19 tys. Z Figmy wracają wszystkie tokeny ze zmienionego koszyka (ok. 6), a `apply` odrzuca te bez zmian.
   - Wynik `retry` (ponad 12 tys. znaków zmian): `node scripts/figma-tokens.mjs script <numery koszyków>` wysyła odciski tokenów z tych koszyków, więc wracają tylko zmienione.
2. Skrypt w Figmie zamienia każdą zmienną na token w formacie Tokens Studio. Reguły sprawdzone 17.12.2026 na wszystkich 761 tokenach pliku:
   - zestaw = `kolekcja/tryb`, ścieżka = nazwa zmiennej podzielona po `/`,
   - alias = `{nazwa.z.kropkami}`, alias z przezroczystością = `rgba({alias}, ułamek)` (Figma trzyma procenty),
   - liczba = `Npx`, tekst ze scope „Font style” = typ `fontWeights`,
   - `$extensions.com.figma.scopes` tylko gdy zmienna nie ma „All scopes”.
3. `node scripts/figma-tokens.mjs apply <wynik.json>` nanosi zmiany bez ruszania kolejności reszty pliku i wypisuje listę „było → jest”. Sprawdza też liczbę tokenów: gdy coś wypadło przy zapisie wyniku, przerywa zamiast usunąć token. „UWAGA, nieopublikowane zmienne” = zapytaj designera, zanim pójdziesz dalej.
4. Pomyłka przy przepisywaniu odcisków niczego nie psuje: token z błędnym odciskiem wraca jako zmiana z tą samą wartością i `apply` go pomija.

## Próba i cofanie

- Zmianę na próbę rób bez merge'a PR. Cofaj w Figmie, nie w repo: przywróć alias (np. `theme/neutrals/200`), a nie kolor wpisany ręcznie. Potem `/sync-design-system tokeny`.
- Po cofnięciu `git diff origin/main origin/figma-sync -- tokens src/styles/generated` ma być pusty.

## Kontrola po stronie kodu

- Próba na dowolnym pliku, bez zmian w repo: `node scripts/build-tokens.mjs <plik.json> <katalog>`.
- `npm test` sprawdza reguły nazw.
- Zmienna albo klasa, która zniknęła, nie daje błędu buildu ani w paczce, ani w aplikacji. Dlatego CI uruchamia `node scripts/check-token-names.mjs`: porównuje nazwy w `tokens.css` i `theme.css` z `main` i zatrzymuje PR, gdy coś znika. Workflow tokenów wpisuje tę listę do PR.

## Usunięta albo przemianowana zmienna

1. Pomyłka: przywróć nazwę w Figmie i uruchom `/sync-design-system tokeny`. CI zrobi się zielone.
2. Zmiana celowa: dodaj `.changeset/usuniete-tokeny.md` z `"@konradkolibski/ds-pilot": major` i listą „stara nazwa → nowa nazwa”. Usuń changeset `patch` `figma-sync-tokens.md`. Major nie wchodzi w aplikacjach sam, developer zatwierdza go ręcznie.
3. Nigdy nie zmieniaj changesetu na major tylko po to, żeby CI było zielone, bez listy dla aplikacji.

## Odstępy a szerokości Tailwinda

- Odstępy z Figmy mają nazwy `3xs`–`10xl`, takie same jak szerokości Tailwinda (`max-w-xl` = 36rem). Bez ochrony `max-w-xl` brałby odstęp 24 px.
- `build-tokens.mjs` dopisuje do `theme.css` `--max-width-*` z wartościami Tailwinda dla każdej wspólnej nazwy. `gap-*`, `p-*`, `m-*`, `w-*`, `size-*` i `min-w-*` dalej biorą odstępy z Figmy, bo używają ich komponenty.
- W aplikacjach `max-w-xl` działa jak w zwykłym Tailwindzie. Pilnuje tego `scripts/tailwind-widths.test.mjs`, który kompiluje klasy prawdziwym Tailwindem.

## Gdy workflow jest czerwony

| Komunikat | Co zrobić |
| --- | --- |
| Stare zestawy są pomieszane z kolekcjami | W `tokens.json` zostały zestawy spoza Figmy. Usuń je w PR, w Figmie nie ma czego zmieniać |
| brak przezroczystości | Skrypt zgubił krycie koloru `alpha-…`. Porównaj wartość z Figmą i regułę w `figma-variables.js` |
| Referencja … wskazuje na token, którego nie ma | Alias w Figmie wskazuje na zmienną z innego pliku (biblioteki). Skrypt czyta tylko zmienne lokalne |
| nieobsługiwane tryby | Kolekcja ma nowy tryb w Figmie. Skrypt zna tylko light i dark |

## Dziennik

| Data | Co umknęło albo zaskoczyło | Reguła |
| --- | --- | --- |
| 2026-12-14 | Nazwy ze spacjami i nawiasami dawały niepoprawny CSS bez błędu | Nazwy czyści skrypt, build przerywa się przy błędnym tokenie |
| 2026-12-14 | Pusty zestaw `global` z „New empty file” zatrzymałby build | Skrypt pomija puste zestawy, pilnuje tego `npm test` |
| 2026-12-14 | Pierwszy prawdziwy eksport (wtyczka 2.13.5, format W3C DTCG) przeszedł bez poprawek | Po imporcie w lewej kolumnie jest 8 kolekcji, a `shadcn colors` ma `shadcn` i `shadcn-dark`. Dopiero wtedy push |
| 2026-12-14 | Dokumentacja wtyczki ostrzega, że ponowny import tworzy nowe zestawy zamiast aktualizować stare | W wersji 2.13.5 aktualizuje poprawnie: zmiana i cofnięcie jednego koloru dały po jednej linii w kodzie. Po imporcie i tak sprawdź, czy kolekcje się nie podwoiły |
| 2026-12-15 | Usunięty token i `max-w-xl` = 24 px psuły aplikację po cichu, CI było zielone (issue #8) | Kontrola nazw w CI z wymogiem changesetu major, `--max-width-*` z wartościami Tailwinda. Obie rzeczy mają testy |
| 2026-12-17 | Tokens Studio było osobnym krokiem designera i osobnym narzędziem | Zmienne czyta `/sync-design-system` (`figma-variables.js`). Próba na prawdziwym pliku: 0 różnic na 761 tokenach |
| 2026-12-17 | Nazwa `sync-tokens` brzmiała jak komenda, a synchronizację robi `/sync-design-system tokeny` | Skill nazywa się `tokeny`: to ściągawka, nie komenda |
| 2026-12-30 | Skrypt z odciskiem na każdy token miał 19 tys. znaków i agent przepisywał go ok. 80 s | Odciski koszyków i skrypt bez komentarzy: ok. 4 tys. znaków. Próba na prawdziwym pliku: 0 różnic na 809 tokenach |
