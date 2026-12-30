---
name: sync-design-system
description: Synchronizuje tokeny i komponenty design systemu z Figmy do kodu (React + Tailwind v4) i Storybooka, a potem dopisuje zmiany do PR „Figma sync” na branchu figma-sync. Bez linku bierze wszystkie otwarte issue „Zmieniono: …”. Przyjmuje też link do jednego issue, do komponentu albo do całej strony Figmy. Używaj, gdy ktoś napisze /sync-design-system, wklei link do issue „Zmieniono: …”, link do Figmy albo zapyta, co nowego wpadło z Figmy.
argument-hint: [nic = wszystkie otwarte issue | link do issue | link do Figmy | tokeny]
---

# /sync-design-system

Dawniej `/sync-component` (do 17.12.2026). Stara nazwa w starszych issue i notatkach oznacza ten sam skill.

Wejście: `$ARGUMENTS`

| Argument | Zakres |
| --- | --- |
| brak | wszystkie otwarte issue „Zmieniono: …”; gdy ich nie ma, wszystkie komponenty z `figma-map.json` |
| link do issue albo `#80` | komponenty tylko z tego issue |
| link do Figmy, jeden albo kilka (zestaw wariantów, komponent, ramka, sekcja, strona) | tylko te komponenty, także nowe |
| `tokeny` | same tokeny |

Tokeny synchronizują się zawsze wszystkie, przy każdym argumencie.

Wynik: tokeny, komponent, story i changeset zaktualizowane, commit na `figma-sync`, PR „Figma sync” otwarty albo uzupełniony.

## Zasady, których nie łamiesz

- Prowadzisz użytkownika za rękę: każda wiadomość, po której czekasz na niego, ma mapę etapów i blok „👉 Twój ruch” (sekcja „Prowadzenie za rękę”).
- Figma jest źródłem prawdy. Przepływ jest jednokierunkowy: niczego nie zapisujesz w Figmie.
- Style tylko z tokenów: klasy Tailwinda z `src/styles/generated/theme.css` (np. `bg-primary`, `px-lg`, `rounded-md`). Zero wartości arbitralnych (`bg-[#…]`, `p-[12px]`) i zero `style={{…}}` z kolorami lub px. Lint to blokuje.
- Jeśli w Figmie jest wartość bez tokenu (np. kolor spoza zmiennych), nie wymyślaj tokenu: wypisz to w PR jako pytanie do designera.
- `tokens/tokens.json` zmieniasz tylko przez `node scripts/figma-tokens.mjs apply` (krok 3), nigdy ręcznie. `src/styles/generated/*` tylko przez `npm run tokens`.
- Nie usuwaj ani nie zmieniaj nazw istniejących propsów, chyba że Figma je usunęła. Wtedy to zmiana major.

## Kroki

1. **Zakres i plan.** Najpierw `node scripts/figma-questions.mjs list`: otwarte pytania do designera (o to samo nie pytasz drugi raz).
   - **Bez argumentu albo z issue:** `node scripts/figma-issues.mjs [#80 | link do issue]`. Wypisuje, ile issue wpadło, co w nich jest i node'y do kroku 4. Pokaż tę listę użytkownikowi (wzór „Co wpadło”) i **od razu pracuj dalej, nie czekaj na zgodę**: porównanie niczego nie zmienia, a komponenty z listy są już w kodzie. Wszystkie issue idą do jednego PR. `fileKey` jest w `figma-map.json`. Następne punkty o linkach pomiń.
   - Issue bez zapisanej listy zmian: przeczytaj jego treść (`gh issue view`) i dodaj node'y sam.
   - Komponenty spoza kodu tylko policz. Nowy komponent powstaje wyłącznie z linku do Figmy.
   - **Z linkiem do Figmy:** z każdego linku wyciągnij `fileKey` i `nodeId` (`node-id=272-27980` → `272:27980`).
   - `/sync-design-system tokeny` robi tylko kroki 2, 3 i 10–13.
   - Link nie musi pochodzić z issue. Komponent opublikowany wcześniej, którego nie ma w kodzie, synchronizujesz tak samo: designer kopiuje link (Copy link to selection), bez nowego Publish i bez numeru issue. To nowy komponent (krok 6) i changeset minor.
   - Node z linku jest w `figma-map.json`: komponent jest znany, pomiń dwa następne punkty i idź do kroku 2.
   - Dla pozostałych linków uruchom `scripts/figma-page-components.js` przez `use_figma` (tylko odczyt, `__NODE_ID__` = node z linku). Link do zestawu wariantów da jeden komponent, link do strony, sekcji albo ramki da wszystkie komponenty główne w środku. Instancji skrypt nie zwraca, więc przykłady zbudowane z instancji odpadają same.
   - Połącz wyniki w jeden plik JSON i uruchom `node scripts/figma-plan.mjs <plik>`. Dzieli listę na: „sprawdzę” (są w `figma-map.json`), „utworzę” (nowe), „pominięte” (nazwa od `.` albo `_` = prywatne; ramka lub sekcja „Examples”, „Usage”, „Docs”, „Przykłady” = przykłady) i „na następny raz” (ponad limit 5 nowych na uruchomienie, z gotową komendą). Sprawdzanie znanych komponentów nie ma limitu, bo robi je jedno wywołanie.
   - Każdemu komponentowi z planu nadaj poziom trudności (sekcja „Poziom trudności” niżej) i pokaż go w planie. Najwyżej jeden komponent trudny na uruchomienie.
   - Gdy plan ma więcej niż jeden komponent albo cokolwiek pominiętego: pokaż go designerowi i poczekaj na potwierdzenie. Designer może dopisać „bez X” albo „dodaj też X”. Przy jednym komponencie z linku do zestawu idź dalej bez pytania.
   - Krok 4 zrób raz dla wszystkich komponentów. Kroki 5–10 tylko dla nowych i zmienionych, po kolei, każdy kończąc osobnym commitem (krok 11). Pozostałe wypisz w raporcie jako „bez zmian”.

2. **Branch.** `git fetch origin`. Jeśli istnieje `origin/figma-sync`: `git checkout figma-sync && git pull --ff-only`, a potem `git merge --ff-only origin/main` (po merge'u poprzedniego PR branch jest za `main`; jeśli się nie da, zwykły `git merge origin/main`). Jeśli nie: `git checkout -b figma-sync origin/main`. Potem `npm install`: zmiany z `main` mogą dodać pakiet (np. dodatek do Storybooka), a bez niego lokalny Storybook nie pokaże nowej funkcji. Przy niezacommitowanych zmianach w drzewie: zatrzymaj się i zapytaj.

3. **Tokeny (zawsze, przed komponentami).** Zmienne Figmy czytasz sam, bez Tokens Studio. Komponent może już używać nowego tokenu, więc tokeny idą pierwsze.
   - Znajdź serwer Figma MCP z dostępem do pliku: `create_session` z `fileKey`. Przy błędzie dostępu sprawdź inne serwery Figma, a gdy żaden nie działa: `whoami` i powiedz użytkownikowi, które konto trzeba podłączyć.
   - `node scripts/figma-tokens.mjs script > <plik tymczasowy>.js`, potem przekaż całą treść pliku jako kod do `use_figma` (tylko odczyt). Skrypt wysyła do Figmy odciski obecnego `tokens.json` (128 koszyków) i odsyła tylko różnice. Nie czytaj przy tym `tokens.json` ani `figma-variables.js`.
   - Wynik zapisz do pliku i uruchom `node scripts/figma-tokens.mjs apply <plik>`. „Tokeny bez zmian.” = przejdź do kroku 4. „Dużo zmian naraz” = uruchom podaną komendę i powtórz.
   - Są zmiany: `npm run tokens`, a potem `node scripts/check-token-names.mjs origin/main`. Gdy znika nazwa, zatrzymaj się i zapytaj designera, czy to pomyłka (wtedy cofa w Figmie), czy zmiana celowa (changeset major z listą „stara nazwa → nowa”, jak w skillu `tokeny`).
   - Changeset `.changeset/figma-sync-tokens.md` z `patch` i zdaniem „Tokeny zaktualizowane z Figmy.”, jeśli go nie ma.
   - Commit `feat(tokens): tokeny z Figmy` z `tokens/tokens.json`, `src/styles/generated/*` i changesetem, `git push origin figma-sync`. Listę zmian z `apply` wklej do PR (krok 11).

4. **Co się zmieniło (jedno wywołanie na wszystkie komponenty, sam, bez pytania designera).**
   - `node scripts/figma-snapshots.mjs script <node…> > <plik tymczasowy>.js` z node'ami wszystkich komponentów z planu, także nowych. Całą treść przekaż do `use_figma` (tylko odczyt). Wyślij to w tej samej wiadomości co skrypt tokenów z kroku 3: oba tylko czytają, więc mogą iść równolegle.
   - Wynik zapisz do pliku i uruchom `node scripts/figma-snapshots.mjs diff <plik>`. Wypisuje zmiany, np. `rad: "radius-lg" → "radius-xl" (wszystkie Size=Large)`, komponenty bez zmian, nowe i usunięte. Listę zmian synchronizujesz w kodzie i wklejasz do PR.
   - **„UWAGA, nieopublikowane zmiany w Figmie”** (przy komponentach albo przy tokenach z kroku 3): skrypt widzi bieżący plik, a nie ostatni Publish. Zatrzymaj się przed zmianą kodu i zapytaj designera: opublikuje teraz, synchronizować mimo to, czy pominąć ten komponent.
   - „Bez zmian” = koniec pracy nad tym komponentem: bez odczytu z kroku 5, bez commita. Gdy issue zgłaszało jego zmianę, to zwykle zmieniła się wartość tokenu (jest w kroku 3).
   - „Nie ma ich już w Figmie”: nie usuwaj kodu. Dopisz pytanie do listy (krok 12). Usunięcie to changeset major i decyzja designera.
   - Nigdy nie pytaj designera, co zmienił.
   - Niespójności między wariantami tego samego rozmiaru lub stanu (np. jeden rozmiar bez podkreślenia) nie przenoś do kodu: to pytania do designera (krok 12).
   - Po zmianie kodu i wpisie w mapie (krok 6) zapisz zrzut: `node scripts/figma-snapshots.mjs save <plik> <Nazwa>` i dodaj `figma-snapshots/<Nazwa>.json` do commita. Zrzutu nie edytujesz ręcznie.

5. **Pełny odczyt z Figmy: tylko nowy komponent albo zmiana, której diff nie tłumaczy** (nowy wariant, nowy element w środku, zmieniony układ). Przy zmianie wartości (kolor, radius, odstęp, font) wystarczy lista z kroku 4: nie czytaj reszty, bo to najdroższy krok.
   - Załaduj skill `figma:figma-design-to-code`, potem `get_design_context` dla `nodeId` (to jest REFERENCJA, nie kod do wklejenia). Do tego `get_screenshot`. `get_metadata` i `get_variable_defs` tylko, gdy czegoś brakuje: warianty, zmienne, teksty i ikony są już w zrzucie.

6. **Mapa.** W `figma-map.json` znajdź wpis po `figmaNodeId`, a jeśli go brak, po nazwie.
   - Brak wpisu = nowy komponent: utwórz `src/components/<Nazwa>/<Nazwa>.tsx` i `<Nazwa>.stories.tsx`, dodaj eksport w `src/index.ts` i wpis w `figma-map.json` (`figmaNodeId`, `source`, `stories`).
   - Uzupełnij puste `figmaNodeId` w istniejącym wpisie.

7. **Komponent.** Właściwości wariantów z Figmy (np. `Size=Small, State=Default`) mapuj na propsy (`size: 'sm' | 'md'`). Stany interakcji (hover, focus, disabled) odwzoruj klasami Tailwinda, nie osobnymi propsami. Element interaktywny (przycisk, link, checkbox, przełącznik) zawsze ma `cursor-pointer`: Figma tego nie pokazuje, a przeglądarka domyślnie daje na przycisku strzałkę. Pilnuje tego `npm test`. Zachowaj istniejące API.

8. **Story.** Załaduj skill `storybook-stories` i trzymaj się jego układu i listy kontrolnej: Default, Variants, Sizes, States, WithIcon, Loading, strona Docs, light i dark.

9. **Changeset.** Plik `.changeset/sync-<nazwa-kebab>.md` (nadpisz, jeśli istnieje):
   - `patch`: zmiana wyglądu bez zmiany API,
   - `minor`: nowy komponent, wariant albo prop,
   - `major`: usunięty lub przemianowany prop albo wariant.
   Treść: jedno zdanie po polsku, co się zmieniło.

10. **Sprawdzenie.** `npm test`, `npm run lint`, `npm run typecheck`, `npm run build-storybook`. Uruchom je równolegle, w jednym wywołaniu. Napraw błędy. Porównaj zrzut z Figmy ze story: uruchom `npm run dev` i obejrzyj story w przeglądarce, jeśli masz narzędzie do zrzutów. Różnice, których nie da się usunąć tokenami, wypisz w PR.
   - Publiczny Storybook pokazuje tylko `main`, więc przed merge'em zmianę widać wyłącznie lokalnie.

11. **Commit i PR.**
   - `git add` tylko zmienione pliki komponentu, story, `src/index.ts`, `figma-map.json`, `figma-snapshots/<Nazwa>.json` i changeset.
   - Commit: `feat(ds): sync <Nazwa> z Figmy`. `git push origin figma-sync`.
   - `gh pr list --head figma-sync --base main --state open --json number`. Brak PR: `gh pr create --base main --head figma-sync --title "Figma sync" --body-file .github/pull_request_template.md`. Jest PR: `gh pr comment` z podsumowaniem.
   - Issue zamykasz sam, bez numeru od designera: `gh issue list --label figma-sync --state open --json number,body > <plik tymczasowy>`, potem `node scripts/figma-close.mjs <plik> <figmaNodeId każdego komponentu zsynchronizowanego w tym PR>`. Wypisane linie `Closes #…` dopisz do opisu PR (`gh pr edit --body` z dotychczasową treścią), bez powtórzeń. Skrypt wybiera issue, w których każdy komponent z kodu jest już zsynchronizowany. Tokeny krok 3 sprawdza zawsze, więc issue z samymi tokenami zamyka każdy sync.
   - Przed zamknięciem uruchom `node scripts/figma-issues.mjs` drugi raz (z tym samym argumentem): Figma dosyła części Publish przez kilka minut, więc issue rosną i pojawiają się nowe. Dopisane komponenty porównaj (krok 4) w tym samym PR, zanim dodasz `Closes`.
   - Issue bez zapisanego stanu (sprzed 17.12.2026) skrypt pomija: gdy zsynchronizowałeś wszystko z jego treści, dopisz `Closes #…` sam.

12. **Raport dla użytkownika** (po polsku): krótkie podsumowanie, a pod nim **cała aktualna treść PR** (`gh pr view <numer> --json body --jq .body`) wklejona w czacie, z pytaniami do designera (wartości bez tokenów, niejasne warianty) jako numerowaną listą. Designer odpowiada w czacie, bez wchodzenia na GitHuba.
    - Odpowiedzi designera: nanieś zmiany w kodzie, gdy trzeba, a decyzje dopisz komentarzem do PR (`gh pr comment`, „Odpowiedzi designera: 1. … 2. …”). Pytanie z odpowiedzią przekreśl w opisie PR (`~~…~~` + odpowiedź) i wklej nową treść PR do czatu.
    - **Stała lista pytań** (issue „Pytania do designera”, numer w `figma-map.json`): każde nowe pytanie dodaj przez `node scripts/figma-questions.mjs add <Komponent> "<pytanie z propozycją>"` i podaj w raporcie z numerem (P5). Odpowiedź: `answer P5 "<odpowiedź>"`, a gdy designer ma jeszcze coś zmienić w Figmie, z `--figma`. Gdy diff pokaże, że już to zmienił: `close P5 "Zmienione w Figmie."`. W raporcie pokaż wynik `list`, stare pytania bez ponownego opisywania.
    - Raport kończy się blokiem „Twój ruch” (sekcja „Prowadzenie za rękę”, wzór „Sprawdź i zmerguj”). Merge dopiero, gdy użytkownik potwierdzi, że story zgadza się z Figmą.
    - PR z komponentem średnim albo trudnym: merge dopiero, gdy programista zatwierdzi PR na GitHubie (Approve). Napisz to w bloku „Twój ruch” i podaj link do PR, który użytkownik ma wysłać programiście.

13. **Merge, gdy użytkownik napisze „zmerguj”.** Sam nigdy go nie zaczynasz.
    - `gh pr checks <numer> --watch --interval 10`. Czerwone CI: nie merguj, napisz, co nie przeszło, i napraw.
    - Zielone: `gh pr merge <numer> --merge --match-head-commit <sha>`. Potem sprawdź, że PR ma stan MERGED, a issue z `Closes #…` są zamknięte.
    - Poczekaj na workflow Release na `main` (`gh run watch`), bo on wydaje paczkę i publikuje Storybooka. Dopiero wtedy napisz, że zmiana jest publiczna (wzór „Po merge'u”).

## Prowadzenie za rękę

Pisz tak, jakby po drugiej stronie była osoba, która pierwszy raz widzi ten proces i nie zna GitHuba ani terminala. Ma w każdej chwili wiedzieć: co się właśnie stało, co ma teraz zrobić i po czym pozna, że się udało.

### Zasady

1. **Mapa na starcie i przy każdym zatrzymaniu**, jedna linia z pogrubionym bieżącym etapem: `Figma → porównanie → kod → **Twoje sprawdzenie** → merge → publiczny Storybook`.
2. **Każda wiadomość, po której czekasz na użytkownika, kończy się blokiem „👉 Twój ruch”.** Jeden ruch naraz, z czasem. Kroki numerowane, najwyżej 5, w każdym jedna czynność: gdzie kliknąć, co wpisać, co powinno być widać.
3. **Podaj dokładne słowo odpowiedzi**, np. napisz „zmerguj”, oraz co zrobić, gdy coś się nie zgadza.
4. **Pojęcie wyjaśnij przy pierwszym użyciu**, w nawiasie, kilkoma słowami: PR (paczka zmian do zatwierdzenia), merge (zatwierdzenie zmian do głównej wersji), CI (automatyczne testy na GitHubie), Publish (wysłanie zmian do biblioteki Figmy).
5. **Linki zawsze pełne i klikalne**, prosto do miejsca: komponent w Figmie, story w Storybooku, PR. Komenda w osobnym bloku kodu. Nie każ szukać.
6. **Nie obiecuj, czego nie sprawdziłeś.** „CI jest zielone” tylko po sprawdzeniu.
7. Gdy użytkownik nie ma nic do zrobienia, napisz to wprost: „Nic nie musisz robić”.

### Wzory

**Co wpadło (krok 1, bez argumentu albo z issue)**

> Figma → **porównanie** → kod → Twoje sprawdzenie → merge → publiczny Storybook
>
> Z Figmy wpadły 2 issue (zgłoszenia zmian po Publish):
> - **[#83](https://github.com/KonradKolibski/ds-storybook-pilot/issues/83)** (30.12, 10:14): Button, Switch, 1 token
> - **[#84](https://github.com/KonradKolibski/ds-storybook-pilot/issues/84)** (30.12, 12:30): Badge
>
> Sprawdzam tokeny i 3 komponenty. 32 komponenty nie są jeszcze w kodzie, więc je pomijam. **Nic nie musisz robić.**

Bez otwartych issue: „Nic nowego nie wpadło. Dla pewności porównuję tokeny i wszystkie komponenty z kodu”. Gdy i tam nie ma zmian, zakończ jednym zdaniem: bez brancha, commita i PR.

**Nieopublikowane zmiany (krok 4)**

> Figma → **porównanie** → kod → Twoje sprawdzenie → merge → publiczny Storybook
>
> Zatrzymałem się: Radio ma w Figmie zmianę, której nie ma jeszcze w bibliotece. Krycie Checked + Disabled: 30% → 50%.
>
> **👉 Twój ruch (ok. 1 min)**
> 1. W Figmie otwórz panel Assets → ikona książki (Libraries) → Publish.
> 2. W opisie wpisz, co się zmieniło, i kliknij Publish.
> 3. Napisz tutaj „opublikowane”.
>
> Inaczej? „sync mimo to” = biorę zmianę bez Publish. „pomiń” = nic nie zmieniam.

**Sprawdź i zmerguj (krok 12)**

> Figma → porównanie → kod → **Twoje sprawdzenie** → merge → publiczny Storybook
>
> Kod jest gotowy i czeka w PR #78 (paczka zmian do zatwierdzenia). Jeszcze nic nie jest publiczne.
>
> [cała treść PR]
>
> **👉 Twój ruch (ok. 3 min)**
> 1. Uruchom Storybooka (podgląd komponentów na Twoim komputerze): `npm run dev`. Gdy działa, przejdź dalej.
> 2. Otwórz [Radio → States](http://localhost:6006/?path=/story/components-radio--states).
> 3. Na dole kliknij zakładkę **Design**: to ten sam komponent w Figmie. Porównaj Checked + Disabled, krycie ma być 50%.
> 4. Zgadza się? Napisz „zmerguj”. Nie zgadza się? Napisz, co widzisz, np. „kolor jest za jasny”.

W kroku 3 zawsze podaj, na co patrzeć: wariant i oczekiwaną wartość z listy zmian, nie „porównaj z Figmą”. Przy zmianie tokenów wskaż story, w której token widać, i zakładkę „Kod komponentu” z tabelą zmiennych. Otwarte pytania (P1, P2…) pokaż pod blokiem jako „Możesz odpowiedzieć teraz albo później”.

**Po merge'u (krok 13)**

> Figma → porównanie → kod → Twoje sprawdzenie → merge → **publiczny Storybook**
>
> Gotowe: Radio jest w głównej wersji. Issue #77 zamknięte. Wersja paczki: bez zmian (albo: 0.3.3).
>
> **👉 Nic nie musisz robić.** Zmianę widać na [publicznym Storybooku](https://konradkolibski.github.io/ds-storybook-pilot/). Następnym razem zacznij tak samo: zmiana w Figmie → Publish → po kilku minutach samo `/sync-design-system`.

### Dużo komponentów naraz

„Twój ruch” ma najwyżej 5 kroków także przy 30 komponentach. Zamiast wydłużać listę:

1. **Bez zmian:** jedna linia („18 bez zmian, nic nie musisz robić”).
2. **Ta sama zmiana w wielu komponentach** (np. nowy radius w 12): jedna pozycja z 2 przykładami do obejrzenia, najlepiej najmniejszym i największym. Resztę porównujesz sam (krok 10) i piszesz wprost, że użytkownik jej nie oglądał.
3. **Reszta w porcjach po najwyżej 5 komponentów**: tabela „komponent (link do story) | na co patrzeć”. Najpierw nowe oraz średnie i trudne, potem zmiany wyglądu. Nagłówek „Porcja 1 z 3”.
4. Po każdej porcji użytkownik pisze „dalej” albo co poprawić, np. „Badge za jasny”. Następną porcję pokazujesz dopiero wtedy.
5. Sprawdzone komponenty odhaczaj w opisie PR, żeby dało się przerwać i wrócić później. Słowo „zmerguj” podajesz dopiero po ostatniej porcji.

Pytania do designera też pokazuj najwyżej po 5, najpierw te, które blokują merge.

### Gdy użytkownik utknie

| Objaw | Co mu napisać |
| --- | --- |
| W zakładce Design ciągle „Log in to Figma”, choć logowanie przeszło | Przeglądarka blokuje ciasteczka Figmy w ramce. Brave: ikona lwa w pasku adresu → Advanced options → „Block third-party cookies” zmień na „Allow all cookies”, potem F5. Chrome: ikona przy pasku adresu → pliki cookie innych firm → zezwól dla tej strony |
| Nie chce albo nie może się zalogować | Link „Komponent w Figmie” na górze strony Docs otwiera Figmę w osobnej karcie |
| `npm run dev` zgłasza brak pakietów | `npm install`, potem jeszcze raz `npm run dev` |
| W Storybooku nie widać zmiany | Lokalny folder musi być na branchu `figma-sync`. Publiczny Storybook pokazuje zmianę dopiero po merge'u |

Nowy objaw, na którym ktoś utknął, dopisz do tej tabeli.

## Poziom trudności

Poziom wpisz w `figma-map.json` (`"poziom": "łatwy"`, `"średni"` albo `"trudny"`). Przy wątpliwości wybierz wyższy.

| Poziom | Po czym poznać | Przykłady |
| --- | --- | --- |
| łatwy | tylko wygląd i stany (hover, focus, disabled); zachowanie daje sama przeglądarka | Button, Badge, Avatar, Icon Button, Radio na natywnym `input` |
| średni | własna obsługa klawiatury między elementami albo rozwijanie i zwijanie | Tabs, Accordion, Button Group, Toggle Group |
| trudny | warstwa nad stroną, pułapka fokusu (fokus nie wychodzi poza okno), lista z filtrowaniem, pozycjonowanie względem innego elementu | Dialog, Combobox, Dropdown Menu, Tooltip, Sidebar |

### Co robisz na każdym poziomie

- **Łatwy:** kroki jak wyżej.
- **Średni i trudny:** zachowanie z gotowej biblioteki (Radix), nie pisane od zera. Wygląd dalej tylko z tokenów.
- **Średni i trudny:** test zachowania obok komponentu, `src/components/<Nazwa>/<Nazwa>.test.tsx`, np. „Escape zamyka okno”, „strzałka w prawo przechodzi do następnej zakładki”. Przy pierwszym takim komponencie dodaj Vitest i Testing Library i dopisz `vitest run` do `npm test`.
- **Trudny:** najpierw części (np. pole, tag, lista), każda jako osobny komponent i osobny commit, potem całość.

`npm test` (`scripts/component-level.test.mjs`) pilnuje, że każdy wpis ma poziom, a średni i trudny mają test zachowania, który `npm test` uruchamia.

### Pytania o zachowanie (średni i trudny)

Figma nie pokazuje zachowania, więc go nie zgadujesz. W opisie PR sekcja `## Pytania o zachowanie`: każde pytanie z Twoją propozycją, żeby designer mógł odpisać „tak” albo „nie, …”, np. „Kliknięcie poza oknem zamyka Dialog. Zostawić?”. Propozycje bierz ze wzorców WAI-ARIA (APG). Pytaj zawsze o:

1. Zamykanie: Escape, kliknięcie poza komponentem, przycisk X.
2. Fokus: gdzie trafia po otwarciu i gdzie wraca po zamknięciu.
3. Klawiaturę: strzałki, Home i End, czy z końca listy wraca na początek.
4. Animację: czy jest i ile trwa.
5. Długą treść: przewijanie, ucinanie tekstu, mały ekran.

Odpowiedzi obsługujesz jak inne pytania do designera (krok 12).

### Do sprawdzenia przez programistę

W opisie PR sekcja `## Do sprawdzenia przez programistę`: każdy punkt to `plik:linia` i jedno zdanie, czego nie jesteś pewien. Obowiązkowa przy komponencie średnim i trudnym. Przy łatwym dodaj ją zawsze, gdy masz jakąkolwiek wątpliwość co do kodu.

CI (`.github/workflows/pr-sections.yml`) blokuje PR, który zmienia komponent średni albo trudny, a nie ma obu sekcji z co najmniej jednym punktem.

## Dopisywanie reguł

| Data | Co umknęło | Reguła |
| --- | --- | --- |
| 2026-12-15 | Agent zapytał designera, co zmienił w Buttonie (144 warianty) | Krok 4: zrzut `figma-snapshots/` i `figma-diff.mjs` same wypisują zmiany |
| 2026-12-16 | Designer szukał nowych kolorów na publicznym Storybooku przed merge'em | Krok 12: raport każe sprawdzić `npm run dev` przed merge'em |
| 2026-12-16 | Nie było opisane, co zrobić z komponentem opublikowanym przed podłączeniem webhooka | Krok 1: link prosto z Figmy, bez issue i bez nowego Publish |
| 2026-12-16 | Kilka komponentów z jednej strony wymagało osobnych komend i linków | Krok 1: link do strony albo kilka linków, plan z `figma-plan.mjs`, limit 5 na uruchomienie |
| 2026-12-17 | Designer musiał robić osobny push w Tokens Studio, a zapomniany push gubił tokeny | Krok 3: agent czyta zmienne Figmy sam (`figma-variables.js` + `figma-tokens.mjs`), przed komponentami |
| 2026-12-17 | Nazwa `sync-component` nie pasowała, odkąd skill synchronizuje też tokeny | Skill nazywa się `sync-design-system` |
| 2026-12-17 | Po syncu bez numeru issue 12 issue z jednego Publish zostało otwartych | Krok 11: `figma-close.mjs` sam dobiera `Closes #…`. Workflow łączy części Publish w jedno issue i pomija Publish bez kodu i tokenów |
| 2026-12-17 | Designer musiał wchodzić na GitHuba, żeby przeczytać PR i odpowiedzieć na pytania | Krok 12: pełna treść PR w czacie, odpowiedzi agent zapisuje komentarzem w PR |
| 2026-12-17 | Lokalny Storybook nie miał zakładki Design, bo po pobraniu zmian nikt nie uruchomił `npm install` | Krok 2: `npm install`; `npm run dev` sprawdza pakiety (`scripts/check-deps.mjs`) |
| 2026-12-17 | Designer nie widział w Storybooku, z jakich zmiennych zbudowany jest komponent | Zakładka „Kod komponentu” i sekcja na dole Docs: cały plik i tabela „klasa → zmienna w Figmie → light / dark”; `npm test` sprawdza, że każdy komponent z `figma-map.json` ją ma |
| 2026-12-30 | Zrzut widział tylko pierwszy tekst komponentu i nie widział podmiany ikony | Krok 4: zrzut ma wszystkie teksty, font, ikonę po nazwie komponentu i jej kolor (`figma-snapshots.test.mjs`) |
| 2026-12-30 | Skrypt tokenów miał 19 tys. znaków, agent przepisywał go ok. 80 s przy każdym syncu | Krok 3: odcisk na koszyk, nie na token. Test pilnuje, że skrypt ma mniej niż 6 tys. znaków |
| 2026-12-30 | Skill kazał czytać z Figmy wszystko przed sprawdzeniem, czy coś się zmieniło | Krok 4 (porównanie wszystkich naraz) jest przed krokiem 5 (pełny odczyt), a krok 5 tylko dla nowych i niejasnych |
| 2026-12-30 | Sync czytał zmiany z Figmy, których designer jeszcze nie opublikował | Krok 4: ostrzeżenie „nieopublikowane zmiany” i pytanie przed zmianą kodu |
| 2026-12-30 | Pytania ginęły po merge'u PR: o Radio 30% agent pytał trzy razy, dwa pytania z grudnia nie dostały odpowiedzi | Krok 12: stała lista w jednym issue, `figma-questions.mjs` |
| 2026-12-30 | Raport zakładał, że czytelnik zna proces: nie mówił po kolei, co kliknąć, na co patrzeć i co odpisać | Sekcja „Prowadzenie za rękę”: mapa etapów, jeden „Twój ruch” naraz, wzory wiadomości. Krok 13 opisuje merge |
| 2026-12-30 | Zakładka Design pokazywała ekran logowania mimo zalogowania (Brave blokuje ciasteczka w ramce) | Tabela „Gdy użytkownik utknie” |
| 2026-12-30 | Issue #80 urosło o Switch już po odczycie i sync prawie je zamknął bez sprawdzenia Switcha | Krok 11: gdy `figma-close.mjs` nie wypisze issue, przeczytaj je ponownie |
| 2026-12-30 | Trzeba było wklejać link do issue, choć agent i tak sam pobiera listę otwartych issue | Krok 1: bez argumentu bierze wszystkie otwarte issue (`figma-issues.mjs`), link tylko zawęża |
| 2026-12-18 | Skill nie mówił, jak budować komponenty z zachowaniem, którego Figma nie pokazuje | Sekcja „Poziom trudności”: poziom w `figma-map.json`, biblioteka zachowań, testy zachowania, pytania o zachowanie do designera i przegląd programisty przy średnich i trudnych |
