// Różnice między zapisanym zrzutem komponentu (figma-snapshots/<Nazwa>.json) a nowym zrzutem z Figmy.
// Użycie: node scripts/figma-diff.mjs figma-snapshots/Button.json /ścieżka/do/nowego.json
// Wypisuje zmiany pogrupowane: ta sama właściwość, stara → nowa wartość, lista wariantów (albo „wszystkie Size=Large”).
import fs from "node:fs";
import { pathToFileURL } from "node:url";

/** Skraca listę wariantów: gdy obejmuje wszystkie warianty z daną wartością właściwości, podaje tylko ją. */
function describe(names, all) {
  if (names.length === all.length) return "wszystkie warianty";
  const byKey = {};
  const add = (k, n) => (byKey[k] ??= []).push(n);
  for (const n of all) for (const kv of n.split(", ")) add(kv, n);
  for (const n of all)
    n.split(", ").forEach((a, i, kvs) =>
      kvs.slice(i + 1).forEach((b) => add(`${a}, ${b}`, n)),
    );
  const picked = new Set(names);
  const parts = [];
  for (const [kv, members] of Object.entries(byKey)) {
    if (members.length > 1 && members.every((m) => picked.has(m))) {
      parts.push(`wszystkie ${kv}`);
      members.forEach((m) => picked.delete(m));
    }
  }
  return [...parts, ...picked].join("; ");
}

// Obiekty zagnieżdżone (np. parts) porównujemy pole po polu: „parts.Toggle” zamiast całego obiektu.
const flat = (row = {}) =>
  Object.fromEntries(
    Object.entries(row).flatMap(([k, v]) =>
      v && typeof v === "object"
        ? Object.entries(v).map(([k2, v2]) => [`${k}.${k2}`, v2])
        : [[k, v]],
    ),
  );

/** Zwarty zrzut ({ variants, props }) → { wariant: { właściwość: wartość } }. */
export function expand(snap) {
  if (!snap.variants) return snap;
  const rows = Object.fromEntries(snap.variants.map((n) => [n, {}]));
  for (const [k, values] of Object.entries(snap.props)) {
    for (const [v, desc] of Object.entries(values)) {
      if (desc === "pozostałe") continue;
      for (const part of desc.split("; ")) {
        const members = part.startsWith("wszystkie ")
          ? snap.variants.filter((n) => {
              const own = n.split(", ");
              return part
                .slice("wszystkie ".length)
                .split(", ")
                .every((kv) => own.includes(kv));
            })
          : [part];
        for (const m of members) if (rows[m]) rows[m][k] = v;
      }
    }
    const rest = Object.keys(values).find((v) => values[v] === "pozostałe");
    if (rest !== undefined)
      for (const n of snap.variants) if (!(k in rows[n])) rows[n][k] = rest;
  }
  return rows;
}

export function diffSnapshots(beforeSnap, afterSnap) {
  const [before, after] = [expand(beforeSnap), expand(afterSnap)];
  const names = Object.keys(after);
  const groups = new Map();
  const added = names.filter((n) => !(n in before));
  const removed = Object.keys(before).filter((n) => !(n in after));
  for (const n of names) {
    if (!(n in before)) continue;
    const [fa, fb] = [flat(before[n]), flat(after[n])];
    for (const k of new Set([...Object.keys(fa), ...Object.keys(fb)])) {
      const a = JSON.stringify(fa[k] ?? null);
      const b = JSON.stringify(fb[k] ?? null);
      if (a === b) continue;
      const key = `${k}: ${a} → ${b}`;
      groups.set(key, [...(groups.get(key) ?? []), n]);
    }
  }
  const lines = [...groups].map(
    ([key, list]) => `- ${key} (${describe(list, names)})`,
  );
  if (added.length) lines.push(`- nowe warianty: ${added.join("; ")}`);
  if (removed.length) lines.push(`- usunięte warianty: ${removed.join("; ")}`);
  return lines;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [beforePath, afterPath] = process.argv.slice(2);
  const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
  const lines = diffSnapshots(read(beforePath), read(afterPath));
  console.log(lines.length ? lines.join("\n") : "Brak zmian względem zrzutu.");
}
