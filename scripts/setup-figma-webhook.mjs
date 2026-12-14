// Podłącza powiadomienia o Publish biblioteki z Figmy: Figma → Cloudflare Worker → issue w GitHubie.
// Uruchom w terminalu, z katalogu głównego repo: node scripts/setup-figma-webhook.mjs
// Tokeny wklejasz tylko tutaj. Skrypt ich nie pokazuje i nie zapisuje na dysku: trafiają do sekretów Cloudflare i GitHuba.
// Można uruchomić ponownie, np. po wygaśnięciu tokenu: istniejący webhook zostanie zaktualizowany.
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = 'KonradKolibski/ds-storybook-pilot';
const map = JSON.parse(fs.readFileSync('figma-map.json', 'utf8'));

const fail = (message) => {
  throw new Error(message);
};

// Na Windows npx to plik .cmd, więc potrzebna jest powłoka. Komendy są stałe, sekrety idą tylko przez stdin.
function run(command, { cwd, input, env, quiet } = {}) {
  const out = quiet ? 'pipe' : 'inherit';
  return spawnSync(command, {
    cwd,
    input,
    env: { ...process.env, ...env },
    shell: true,
    encoding: 'utf8',
    stdio: [input === undefined ? 'inherit' : 'pipe', out, out],
  });
}

let pipedLines;
function askHidden(label) {
  process.stdout.write(`${label}: `);
  if (!process.stdin.isTTY) {
    pipedLines ??= fs.readFileSync(0, 'utf8').split(/\r?\n/);
    process.stdout.write('\n');
    return Promise.resolve((pipedLines.shift() ?? '').trim());
  }
  return new Promise((resolve) => {
    let value = '';
    process.stdin.setRawMode(true).resume().setEncoding('utf8');
    const onData = (chunk) => {
      // Terminal może otoczyć wklejony tekst znacznikami ESC[200~ i ESC[201~.
      // eslint-disable-next-line no-control-regex
      for (const ch of chunk.replace(/\u001b\[20[01]~/g, '')) {
        if (ch === '\u0003') process.exit(130);
        if (ch === '\r' || ch === '\n') {
          process.stdin.off('data', onData).setRawMode(false).pause();
          process.stdout.write(value ? ' (wklejony)\n' : '\n');
          return resolve(value.trim());
        }
        value = ch === '\u007f' || ch === '\b' ? value.slice(0, -1) : value + ch;
      }
    };
    process.stdin.on('data', onData);
  });
}

async function figma(token, url, options = {}) {
  const res = await fetch(`https://api.figma.com${url}`, {
    ...options,
    headers: { 'X-Figma-Token': token, 'Content-Type': 'application/json' },
  });
  return { ok: res.ok, status: res.status, body: await res.json().catch(() => ({})) };
}

async function main() {
  console.log('1/4 Tokeny (nie będą widoczne podczas wklejania)');
  const figmaToken = await askHidden('Token Figmy');
  if (!figmaToken) fail('Brak tokenu Figmy.');
  const hooksUrl = `/v2/webhooks?context=file&context_id=${map.fileKey}`;
  const checks = {
    'file_content:read': `/v1/files/${map.fileKey}?depth=1`,
    'library_assets:read': `/v1/component_sets/${map.components[0].componentSetKey}`,
    'webhooks:read': hooksUrl,
  };
  for (const [scope, url] of Object.entries(checks)) {
    const res = await figma(figmaToken, url);
    if (res.status === 404 && scope === 'library_assets:read') {
      console.log(`Uwaga: ${map.components[0].name} nie jest jeszcze opublikowany w bibliotece Figmy. To nie przeszkadza w podłączeniu.`);
      continue;
    }
    if (!res.ok) fail(`Figma odrzuciła token (${res.status}). Sprawdź zakres ${scope} i czy token jest z konta, które może edytować plik DS.`);
  }

  const githubToken = await askHidden('Token GitHub dla Workera');
  if (!githubToken) fail('Brak tokenu GitHub.');
  const repo = await fetch(`https://api.github.com/repos/${REPO}`, {
    headers: { Authorization: `Bearer ${githubToken}`, 'User-Agent': 'ds-setup' },
  });
  if (!repo.ok) fail(`GitHub odrzucił token (${repo.status}). Token ma mieć dostęp do ${REPO}, Contents: Read and write.`);
  console.log('Oba tokeny działają.');

  console.log('\n2/4 Cloudflare');
  const wrangler = 'npx --yes wrangler@4';
  const who = run(`${wrangler} whoami`, { cwd: 'worker', quiet: true, input: '' });
  if (who.status !== 0 || /not authenticated/i.test(`${who.stdout}${who.stderr}`)) {
    console.log('Otworzy się przeglądarka: zaloguj się i zatwierdź dostęp.');
    if (run(`${wrangler} login`, { cwd: 'worker' }).status !== 0) fail('Logowanie do Cloudflare nie powiodło się.');
  }
  const outFile = path.join(os.tmpdir(), `wrangler-${randomUUID()}.ndjson`);
  const deploy = run(`${wrangler} deploy`, { cwd: 'worker', env: { WRANGLER_OUTPUT_FILE_PATH: outFile } });
  if (deploy.status !== 0) fail('Worker się nie wdrożył. Powód jest w komunikacie powyżej.');
  const output = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : '';
  fs.rmSync(outFile, { force: true });
  const endpoint = output.match(/https:\/\/[\w.-]+\.workers\.dev/)?.[0];
  if (!endpoint) fail('Nie znam adresu Workera. Sprawdź, czy konto Cloudflare ma włączoną domenę workers.dev.');

  console.log('\n3/4 Sekrety');
  const passcode = randomUUID();
  for (const [name, value] of Object.entries({ FIGMA_PASSCODE: passcode, GITHUB_TOKEN: githubToken })) {
    if (run(`${wrangler} secret put ${name}`, { cwd: 'worker', input: value, quiet: true }).status !== 0) fail(`Nie udało się zapisać sekretu ${name} w Cloudflare.`);
  }
  if (run(`gh secret set FIGMA_TOKEN --repo ${REPO}`, { input: figmaToken, quiet: true }).status !== 0) fail('Nie udało się zapisać sekretu FIGMA_TOKEN w GitHubie.');
  console.log('Zapisane.');

  console.log('\n4/4 Webhook w Figmie');
  const ready = async () => {
    const res = await fetch(endpoint, { method: 'POST', body: JSON.stringify({ event_type: 'PING', passcode }) }).catch(() => null);
    return res?.ok;
  };
  let up = false;
  for (let i = 0; i < 24 && !(up = await ready()); i++) await new Promise((r) => setTimeout(r, 5000));
  if (!up) fail(`Worker ${endpoint} nie odpowiada. Uruchom skrypt jeszcze raz za kilka minut.`);

  const existing = (await figma(figmaToken, hooksUrl)).body.webhooks?.find((h) => h.endpoint === endpoint && h.event_type === 'LIBRARY_PUBLISH');
  const settings = { event_type: 'LIBRARY_PUBLISH', endpoint, passcode, status: 'ACTIVE', description: 'ds-storybook-pilot: Publish → issue w GitHubie' };
  const hook = existing
    ? await figma(figmaToken, `/v2/webhooks/${existing.id}`, { method: 'PUT', body: JSON.stringify(settings) })
    : await figma(figmaToken, '/v2/webhooks', { method: 'POST', body: JSON.stringify({ ...settings, context: 'file', context_id: map.fileKey }) });
  if (!hook.ok) fail(`Figma nie przyjęła webhooka (${hook.status}): ${hook.body.message ?? hook.body.err ?? ''}. Sprawdź zakres webhooks:write i prawo edycji pliku.`);
  console.log(`\nGOTOWE. Webhook ${hook.body.id}, status ${hook.body.status}. Teraz Publish biblioteki w Figmie utworzy issue „Zmieniono: …”.`);
}

main().catch((error) => {
  console.error(`\nSTOP: ${error.message}`);
  process.exitCode = 1;
});
