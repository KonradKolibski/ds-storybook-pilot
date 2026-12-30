// Tokeny z Figmy bez Tokens Studio: odciski obecnego tokens/tokens.json dla scripts/figma-variables.js (use_figma)
// i naniesienie różnic, które ten skrypt zwrócił. Format pliku się nie zmienia, więc build tokenów zostaje ten sam.
//
// CLI:
//   node scripts/figma-tokens.mjs script > <plik.js>   kod dla use_figma z odciskami obecnego tokens.json
//   node scripts/figma-tokens.mjs script 3 17 > <plik.js>   drugie podejście, gdy zmian jest dużo (wynik `retry`)
//   node scripts/figma-tokens.mjs apply <wynik.json>   nanosi różnice na tokens/tokens.json i wypisuje listę zmian
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { compactScript } from './figma-script.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const TOKENS = path.join(ROOT, 'tokens', 'tokens.json');
const FIGMA_SCRIPT = path.join(ROOT, 'scripts', 'figma-variables.js');

/** Funkcje konwersji ze skryptu Figmy, żeby obie strony liczyły odciski tym samym kodem. */
export function loadConvert() {
  const src = fs.readFileSync(FIGMA_SCRIPT, 'utf8');
  const body = src.slice(src.indexOf('// CONVERT-START'), src.indexOf('// CONVERT-END'));
  return new Function(`${body}\nreturn { hash, bucketOf, bucketHash, toValue, toToken };`)();
}
const { hash, bucketOf, bucketHash } = loadConvert();
const BUCKET_COUNT = 128;

const isToken = (v) => v && typeof v === 'object' && '$value' in v;
const sets = (json) => Object.keys(json).filter((k) => !k.startsWith('$'));

/** Token w kolejności pól, w jakiej buduje go skrypt Figmy. */
function canonical(t) {
  const out = {};
  if (t.$extensions) out.$extensions = t.$extensions;
  out.$type = t.$type;
  out.$value = t.$value;
  if (t.$description) out.$description = t.$description;
  return out;
}

/** Wszystkie tokeny pliku: { key, set, name, token }. Nazwa jak w Figmie, z „/”. */
export function entries(json) {
  const out = [];
  for (const set of sets(json)) {
    const walk = (node, p) => {
      if (isToken(node)) return out.push({ key: hash(set + '\u0001' + p.join('/')), set, name: p.join('/'), token: node });
      for (const [k, v] of Object.entries(node ?? {})) walk(v, [...p, k]);
    };
    walk(json[set], []);
  }
  return out;
}

/** Odciski dla skryptu Figmy: { klucz zestawu i nazwy: odcisk tokenu }. */
export function index(json) {
  return Object.fromEntries(entries(json).map((e) => [e.key, hash(JSON.stringify(canonical(e.token)))]));
}

/** Odciski koszyków: 128 krótkich skrótów zamiast osobnego dla każdego z ok. 800 tokenów. */
export function bucketIndex(json) {
  const buckets = Array.from({ length: BUCKET_COUNT }, () => []);
  for (const [key, h] of Object.entries(index(json))) buckets[bucketOf(key, BUCKET_COUNT)].push(key + h);
  return buckets.map(bucketHash);
}

/** Kod dla use_figma. `detail` = numery koszyków, dla których wysyłamy też odciski tokenów. */
export function figmaScript(json, detail) {
  const tokens = detail && Object.fromEntries(Object.entries(index(json)).filter(([key]) => detail.includes(bucketOf(key, BUCKET_COUNT))));
  return compactScript(fs.readFileSync(FIGMA_SCRIPT, 'utf8'))
    .replace('__BUCKETS__.split', () => `${JSON.stringify(bucketIndex(json).join())}.split`)
    .replace('const INDEX = __INDEX__;', () => `const INDEX = ${JSON.stringify(tokens ?? null)};`);
}

/** Nanosi wynik skryptu Figmy. Zwraca nowy plik (kolejność istniejących tokenów bez zmian) i listę zmian dla ludzi. */
export function applyChanges(json, result) {
  const out = structuredClone(json);
  const byKey = new Map(entries(out).map((e) => [e.key, e]));
  const log = [];
  const drafts = [];
  // Bez listy `removed` usunięte są te tokeny z odesłanych koszyków, których Figma nie odesłała.
  const returned = new Set((result.changes ?? []).map((c) => hash(c.set + '\u0001' + c.name)));
  const removed = result.removed ?? [...byKey.keys()].filter((k) => result.buckets?.includes(bucketOf(k, BUCKET_COUNT)) && !returned.has(k));
  for (const key of removed) {
    const e = byKey.get(key);
    if (!e) continue;
    const parts = e.name.split('/');
    const parents = [out[e.set]];
    for (const p of parts.slice(0, -1)) parents.push(parents.at(-1)[p]);
    delete parents.at(-1)[parts.at(-1)];
    for (let i = parts.length - 2; i >= 0; i--) if (!Object.keys(parents[i + 1]).length) delete parents[i][parts[i]];
    log.push(`- usunięty: ${e.set} → ${e.name} (było ${e.token.$value})`);
  }
  for (const c of result.changes ?? []) {
    if (!(c.set in out)) {
      out[c.set] = {};
      out.$metadata?.tokenSetOrder?.push(c.set);
      log.push(`- nowy zestaw: ${c.set}`);
    }
    const parts = c.name.split('/');
    let node = out[c.set];
    for (const p of parts.slice(0, -1)) node = node[p] ??= {};
    const old = node[parts.at(-1)];
    if (old && JSON.stringify(canonical(old)) === JSON.stringify(c.token)) continue;
    node[parts.at(-1)] = c.token;
    if (c.draft) drafts.push(c.name);
    log.push(old ? `- zmieniony: ${c.set} → ${c.name}: ${old.$value} → ${c.token.$value}` : `- nowy: ${c.set} → ${c.name} = ${c.token.$value}`);
  }
  const count = entries(out).length;
  if (result.count !== undefined && result.count !== count) {
    throw new Error(`Po zmianach jest ${count} tokenów, a w Figmie ${result.count}. Wynik zapisany do pliku jest niepełny: zapisz go jeszcze raz.`);
  }
  return { json: out, log, drafts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const json = JSON.parse(fs.readFileSync(TOKENS, 'utf8'));
  const [cmd, file, ...rest] = process.argv.slice(2);
  if (cmd === 'script') {
    process.stdout.write(figmaScript(json, file ? [file, ...rest].map(Number) : undefined));
  } else if (cmd === 'apply' && file) {
    const result = JSON.parse(fs.readFileSync(file, 'utf8'));
    const { json: next, log, drafts } = applyChanges(json, result);
    if (result.retry) {
      console.log(`Dużo zmian naraz. Uruchom jeszcze raz: node scripts/figma-tokens.mjs script ${result.retry.join(' ')}`);
    } else if (!log.length) {
      console.log('Tokeny bez zmian.');
    } else {
      fs.writeFileSync(TOKENS, JSON.stringify(next, null, 2));
      console.log(`Zmiany w tokens/tokens.json (${log.length}):\n${log.join('\n')}`);
      if (drafts.length) console.log(`UWAGA, nieopublikowane zmienne w Figmie: ${[...new Set(drafts)].join(', ')}. Zapytaj designera, zanim zaczniesz.`);
    }
  } else {
    console.error('Użycie: node scripts/figma-tokens.mjs script | apply <wynik.json>');
    process.exit(1);
  }
}
