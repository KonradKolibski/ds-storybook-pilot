# Zasady pracy w tym repo

## Schemat flow jest zawsze aktualny
Designer wysyła schemat przełożonemu, więc ma pokazywać to, co działa dziś.

- Gdy zmieniasz workflow (CI, skrypty tokenów, webhook, wydania, Renovate, ręczne kroki), w tym samym PR popraw [docs/flow.html](docs/flow.html): schemat i słownik w drugiej zakładce (`#slownik`). Nowe pojęcie dopisz do słownika, a przy haśle zmień znacznik „plan” na „działa”, gdy coś zostanie podłączone.
- Potem opublikuj go jako nową wersję artefaktu „Flow Figma do Storybooka” (slug `a22c854e-39c9-402e-858f-c8b1d16588ce`) przez `publish_files`, z `index.html` = `docs/flow.html`.
- W PR napisz jednym zdaniem, co zmieniło się na schemacie.
