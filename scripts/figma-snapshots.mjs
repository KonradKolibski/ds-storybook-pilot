// Porównanie komponentów z Figmy z zapisanymi zrzutami (figma-snapshots/<Nazwa>.json): jedno wywołanie use_figma na wszystkie.
//
// CLI:
//   node scripts/figma-snapshots.mjs script [node…]        kod dla use_figma (bez node'ów: wszystkie z figma-map.json)
//   node scripts/figma-snapshots.mjs diff <wynik.json>     co się zmieniło, bez zapisu
//   node scripts/figma-snapshots.mjs save <wynik.json> <Nazwa…>  zapisuje nowe zrzuty zsynchronizowanych komponentów
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { diffSnapshots } from './figma-diff.mjs';
import { compactScript } from './figma-script.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const FIGMA_SCRIPT = path.join(ROOT, 'scripts', 'figma-snapshot.js');

function loadHash() {
  const src = fs.readFileSync(FIGMA_SCRIPT, 'utf8');
  return new Function(`${src.slice(src.indexOf('// HASH-START'), src.indexOf('// HASH-END'))}\nreturn propHash;`)();
}
const propHash = loadHash();

const snapshotFile = (name) => path.join(ROOT, 'figma-snapshots', `${name}.json`);
export const readSnapshot = (name) => (fs.existsSync(snapshotFile(name)) ? JSON.parse(fs.readFileSync(snapshotFile(name), 'utf8')) : null);

/** Odciski zapisanego zrzutu: odcisk → nazwa właściwości („variants” = lista wariantów). */
export function fingerprints(snap) {
  if (!snap) return new Map();
  return new Map([['variants', snap.variants], ...Object.entries(snap.props)].map(([k, v]) => [propHash(k, v), k]));
}

/** Kod dla use_figma: { node: zrzut albo null } → skrypt z odciskami. */
export function figmaScript(snapshots) {
  const targets = Object.fromEntries(Object.entries(snapshots).map(([id, snap]) => [id, [...fingerprints(snap).keys()]]));
  return compactScript(fs.readFileSync(FIGMA_SCRIPT, 'utf8')).replace('const TARGETS = __TARGETS__;', `const TARGETS = ${JSON.stringify(targets)};`);
}

/** Zapisany zrzut + różnice z Figmy → pełny nowy zrzut. */
export function mergeSnapshot(snap, r) {
  const known = fingerprints(snap);
  const props = { ...snap?.props };
  for (const h of r.gone ?? []) if (known.get(h) !== 'variants') delete props[known.get(h)];
  return { variants: r.variants ?? snap?.variants, props: { ...props, ...r.props } };
}

/** Opis różnic dla jednego komponentu: { status, lines, draft }. */
export function describeResult(snap, r) {
  if (r.missing) return { status: 'usunięty', lines: [] };
  if (r.later) return { status: 'później', lines: [] };
  if (!snap) return { status: 'nowy', lines: [], draft: r.draft };
  const lines = diffSnapshots(snap, mergeSnapshot(snap, r));
  return { status: lines.length ? 'zmieniony' : 'bez zmian', lines, draft: r.draft };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'figma-map.json'), 'utf8')).components;
  const nameOf = (id) => map.find((c) => c.figmaNodeId === id)?.name;
  const [cmd, file, ...rest] = process.argv.slice(2);
  if (cmd === 'script') {
    const ids = file ? [file, ...rest] : map.map((c) => c.figmaNodeId);
    process.stdout.write(figmaScript(Object.fromEntries(ids.map((id) => [id, nameOf(id) ? readSnapshot(nameOf(id)) : null]))));
  } else if (cmd === 'diff' && file) {
    const groups = {};
    const drafts = [];
    for (const [id, r] of Object.entries(JSON.parse(fs.readFileSync(file, 'utf8')))) {
      const name = nameOf(id) ?? id;
      const d = describeResult(nameOf(id) ? readSnapshot(name) : null, r);
      (groups[d.status] ??= []).push({ name, id, lines: d.lines });
      if (d.draft) drafts.push(name);
    }
    for (const c of groups.zmieniony ?? []) console.log(`${c.name} (zmieniony):\n${c.lines.join('\n')}`);
    const list = (k) => groups[k]?.map((c) => c.name).join(', ');
    if (groups['bez zmian']) console.log(`Bez zmian: ${list('bez zmian')}`);
    if (groups.nowy) console.log(`Nowe, bez zapisanego zrzutu: ${list('nowy')}`);
    if (groups.usunięty) console.log(`Nie ma ich już w Figmie (zapytaj designera, nie usuwaj sam): ${list('usunięty')}`);
    if (groups.później) console.log(`Za dużo naraz, uruchom jeszcze raz: node scripts/figma-snapshots.mjs script ${groups.później.map((c) => c.id).join(' ')}`);
    if (drafts.length) console.log(`UWAGA, nieopublikowane zmiany w Figmie: ${drafts.join(', ')}. Zapytaj designera, zanim zaczniesz.`);
  } else if (cmd === 'save' && file && rest.length) {
    const result = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const name of rest) {
      const id = map.find((c) => c.name === name)?.figmaNodeId;
      const r = result[id];
      if (!r || r.missing || r.later) {
        console.error(`${name}: brak wyniku z Figmy albo wpisu w figma-map.json.`);
        process.exitCode = 1;
        continue;
      }
      fs.writeFileSync(snapshotFile(name), JSON.stringify(mergeSnapshot(readSnapshot(name), r), null, 2) + '\n');
      console.log(`Zapisany figma-snapshots/${name}.json`);
    }
  } else {
    console.error('Użycie: node scripts/figma-snapshots.mjs script [node…] | diff <wynik.json> | save <wynik.json> <Nazwa…>');
    process.exit(1);
  }
}
