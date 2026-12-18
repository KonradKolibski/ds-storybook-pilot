## Co się zmieniło w Figmie

<!-- Opis z Publish biblioteki albo z pushu tokenów. Link do node'a w Figmie. -->

## Pytania o zachowanie

<!-- Tylko przy komponencie średnim albo trudnym (figma-map.json, „poziom”). Każde pytanie z propozycją, np. „1. Kliknięcie poza oknem zamyka Dialog. Zostawić?” -->

## Do sprawdzenia przez programistę

<!-- Przy komponencie średnim albo trudnym obowiązkowo, przy łatwym, gdy agent ma wątpliwość. Punkt: `plik:linia` i jedno zdanie. -->

## Review (wersja 1)

**Developer DS: kod**
- [ ] Komponent używa tylko tokenów (lint jest zielony)
- [ ] Propsy w kodzie odpowiadają wariantom w Figmie
- [ ] Stories mają układ ze skilla `storybook-stories`, a `States` pokazuje wszystkie stany
- [ ] Komponent średni lub trudny: punkty z „Do sprawdzenia przez programistę” sprawdzone, PR zatwierdzony (Approve)
- [ ] Changeset ma właściwy typ: patch (wartości), minor (nowy wariant lub prop), major (usunięty lub przemianowany prop albo token)

**Designer: wygląd**
- [ ] Story w podglądzie Storybooka (artefakt `storybook-static` z CI) wygląda jak w Figmie
- [ ] Tryb light i dark wyglądają poprawnie

Jeśli coś się nie zgadza: komentarz w PR, potem ponowne `/sync-design-system` albo ręczna poprawka.
