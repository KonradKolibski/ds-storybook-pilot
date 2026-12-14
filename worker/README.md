# Worker webhooka Figmy

Odbiera `LIBRARY_PUBLISH` z Figmy i uruchamia w GitHubie workflow `figma-issue.yml`.

## Wdrożenie (jednorazowo, ok. 10 min)

1. Wygeneruj passcode, np. `node -e "console.log(crypto.randomUUID())"`.
2. W GitHubie utwórz fine-grained token: repo `ds-storybook-pilot`, uprawnienie **Contents: Read and write**.
3. W tym folderze:

```bash
npx wrangler login
npx wrangler secret put FIGMA_PASSCODE
npx wrangler secret put GITHUB_TOKEN
npx wrangler deploy
```

4. Zarejestruj webhook w Figmie (z katalogu głównego repo):

```bash
FIGMA_TOKEN=... FIGMA_FILE_KEY=OvCZ51fp0RWjgvHEVQtW59 FIGMA_PASSCODE=... WEBHOOK_URL=https://figma-library-publish.<konto>.workers.dev node scripts/register-figma-webhook.mjs
```

Figma wysyła na start zdarzenie `PING`. Worker odpowiada na nie `pong`.
