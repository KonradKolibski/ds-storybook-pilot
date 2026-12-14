// Rejestruje webhook Figmy LIBRARY_PUBLISH dla pliku biblioteki DS.
// Wymaga: FIGMA_TOKEN (personal access token z zakresem webhooks:write), FIGMA_FILE_KEY,
//         FIGMA_PASSCODE (ten sam co w Workerze), WEBHOOK_URL (adres Workera).
const { FIGMA_TOKEN, FIGMA_FILE_KEY, FIGMA_PASSCODE, WEBHOOK_URL } = process.env;
const missing = Object.entries({ FIGMA_TOKEN, FIGMA_FILE_KEY, FIGMA_PASSCODE, WEBHOOK_URL })
  .filter(([, v]) => !v)
  .map(([k]) => k);
if (missing.length) {
  console.error(`Brakuje zmiennych: ${missing.join(', ')}`);
  process.exit(1);
}

const res = await fetch('https://api.figma.com/v2/webhooks', {
  method: 'POST',
  headers: { 'X-Figma-Token': FIGMA_TOKEN, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    event_type: 'LIBRARY_PUBLISH',
    context: 'file',
    context_id: FIGMA_FILE_KEY,
    endpoint: WEBHOOK_URL,
    passcode: FIGMA_PASSCODE,
    description: 'ds-storybook-pilot: Publish biblioteki → issue w GitHubie',
  }),
});

const text = await res.text();
if (!res.ok) {
  console.error(`Figma odpowiedziała ${res.status}: ${text}`);
  process.exit(1);
}
const hook = JSON.parse(text);
console.log(`Webhook zarejestrowany: id ${hook.id}, status ${hook.status}`);
