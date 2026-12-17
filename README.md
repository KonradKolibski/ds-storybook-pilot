# ds-storybook-pilot

Pilot flow „Figma → Storybook → aplikacje” w wersji 1 (ręczny review).

- Schemat flow: [docs/flow.html](docs/flow.html), opublikowany w Claude: https://claude.ai/artifact/M2WDQq98vMRqo5iKy3TLE1
- Paczka: `@konradkolibski/ds-pilot` (GitHub Packages)

## Jak to działa

| Krok | Gdzie |
| --- | --- |
| Tokeny ze zmiennych Figmy (`/sync-design-system` → branch `figma-sync`) | `tokens/tokens.json`, `scripts/figma-tokens.mjs` |
| Build tokenów (Style Dictionary) | `scripts/build-tokens.mjs` → `src/styles/generated/` |
| Droga tokenów i kontrola nazw | `.claude/skills/tokeny/` |
| Nazwy z Figmy → nazwy w kodzie | `scripts/normalize-tokens.mjs` |
| Komponenty React + Tailwind v4 | `src/components/` |
| Mapa komponentów Figma → kod | `figma-map.json` |
| Synchronizacja komponentu przez agenta | `.claude/skills/sync-design-system/` |
| Reguły stories (stany, warianty, lista kontrolna) | `.claude/skills/storybook-stories/`, `scripts/stories.test.mjs` |
| Webhook LIBRARY_PUBLISH → issue | `worker/`, `.github/workflows/figma-issue.yml` |
| Wydanie raz dziennie (Changesets) | `.github/workflows/release.yml` |

## Komendy

```bash
npm install
npm run dev            # Storybook na http://localhost:6006
npm run tokens         # tylko build tokenów
npm run build          # paczka do dist/
npm test               # testy nazw tokenów i kompletności stories
npm run lint           # ESLint + Stylelint (zakaz wartości na sztywno)
npx changeset          # opis zmiany do najbliższego wydania
```

## Użycie w aplikacji

```css
/* Tailwind v4 w aplikacji */
@import "tailwindcss";
@import "@konradkolibski/ds-pilot/tokens.css";
@import "@konradkolibski/ds-pilot/theme.css";
```

```tsx
import '@konradkolibski/ds-pilot/styles.css';
import { Button } from '@konradkolibski/ds-pilot';
```

Tryb ciemny: `<html data-theme="dark">`.
