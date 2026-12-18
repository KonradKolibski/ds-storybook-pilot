// Poziom trudności komponentów (skill sync-design-system, sekcja „Poziom trudności”).
// Użycie w CI: PR_BODY="…" node scripts/component-level.mjs pr <plik z listą zmienionych plików>
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export const LEVELS = ['łatwy', 'średni', 'trudny'];
export const SECTIONS = ['Pytania o zachowanie', 'Do sprawdzenia przez programistę'];

/** Komponent średni albo trudny wymaga testu zachowania i przeglądu programisty. */
export const needsReview = (component) => component.poziom === 'średni' || component.poziom === 'trudny';

/** Ścieżka testu zachowania: obok komponentu, `<Nazwa>.test.tsx`. */
export const behaviorTestPath = (component) => component.source.replace(/\.tsx$/, '.test.tsx');

/** Komponenty średnie i trudne, których folder zmienia PR. */
export function reviewedComponents(components, changedFiles) {
  return components.filter(
    (c) => needsReview(c) && changedFiles.some((file) => file.startsWith(`${dirname(c.source)}/`)),
  );
}

/** Treść sekcji `## <tytuł>` z opisu PR (do następnego nagłówka `## `), bez komentarzy HTML. */
export function sectionBody(body, title) {
  const lines = body.replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `## ${title}`);
  if (start === -1) return null;
  const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  return lines.slice(start + 1, end === -1 ? undefined : end).join('\n');
}

/** Błędy opisu PR: brak sekcji albo sekcja bez punktu, gdy PR zmienia komponent średni lub trudny. */
export function prProblems(components, changedFiles, body) {
  const touched = reviewedComponents(components, changedFiles);
  if (touched.length === 0) return [];
  const names = touched.map((c) => `${c.name} (${c.poziom})`).join(', ');
  return SECTIONS.flatMap((title) => {
    const section = sectionBody(body ?? '', title);
    if (section === null) return [`Brak sekcji „## ${title}” w opisie PR. PR zmienia: ${names}.`];
    if (!/^\s*(-|\d+\.)\s+\S/m.test(section))
      return [`Sekcja „## ${title}” nie ma żadnego punktu. PR zmienia: ${names}.`];
    return [];
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href && process.argv[2] === 'pr') {
  const changed = readFileSync(process.argv[3], 'utf8').split(/\r?\n/).filter(Boolean);
  const { components } = JSON.parse(readFileSync(new URL('../figma-map.json', import.meta.url), 'utf8'));
  const problems = prProblems(components, changed, process.env.PR_BODY);
  for (const problem of problems) console.log(`::error::${problem}`);
  if (problems.length === 0)
    console.log('Opis PR ma wymagane sekcje (albo PR nie zmienia komponentu średniego ani trudnego).');
  process.exit(problems.length ? 1 : 0);
}
