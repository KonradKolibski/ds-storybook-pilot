# Worker webhooka Figmy

Odbiera `LIBRARY_PUBLISH` z Figmy i uruchamia w GitHubie workflow `figma-issue.yml`.

## Wdrożenie (jednorazowo, ok. 10 min)

1. Token Figmy z konta, które może edytować plik DS. Zakresy: `file_content:read`, `library_assets:read`, `webhooks:read`, `webhooks:write`.
2. Token GitHub (fine-grained): tylko repo `ds-storybook-pilot`, **Contents: Read and write**.
3. W katalogu głównym repo, w terminalu:

```bash
node scripts/setup-figma-webhook.mjs
```

Skrypt pyta o oba tokeny, wdraża Workera, zapisuje sekrety w Cloudflare i GitHubie i rejestruje webhook. Hasło między Figmą a Workerem losuje sam. Po wygaśnięciu tokenu uruchom go jeszcze raz.

Test Workera: `npm test` (`scripts/worker.test.mjs`).
