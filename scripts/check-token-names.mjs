// Zatrzymuje PR, w którym znikają nazwy tokenów (zmienne CSS i klasy Tailwinda).
// Aplikacja, która ich używa, po cichu traci kolor albo rozmiar, a build i tak przechodzi.
// Usunięcie albo zmiana nazwy jest dozwolona tylko ze changesetem major: wtedy aplikacje zatwierdzają nową wersję ręcznie.
//
//   node scripts/check-token-names.mjs [ref]             błąd, gdy coś znika bez changesetu major (CI)
//   node scripts/check-token-names.mjs [ref] --markdown  lista do komentarza w PR, bez błędu
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const FILES = ['src/styles/generated/tokens.css', 'src/styles/generated/theme.css'];

export const cssNames = (css) => new Set([...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]));

export function removedNames(before, after) {
  const now = cssNames(after);
  return [...cssNames(before)].filter((name) => !now.has(name)).sort();
}

export const hasMajorChangeset = (files) => files.some((text) => /^\s*["']?@konradkolibski\/ds-pilot["']?\s*:\s*major\s*$/m.test(text));

function main() {
  const [ref = 'origin/main', mode] = process.argv.slice(2);
  const removed = FILES.flatMap((file) => {
    let before = '';
    try {
      before = execFileSync('git', ['show', `${ref}:${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      return []; // plik jest nowy
    }
    return removedNames(before, fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
  });
  const changesets = fs.readdirSync('.changeset').filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => fs.readFileSync(`.changeset/${f}`, 'utf8'));
  const major = hasMajorChangeset(changesets);
  const list = removed.map((name) => `- \`${name}\``).join('\n');

  if (mode === '--markdown') {
    if (removed.length) {
      console.log(`### Znikają nazwy tokenów (${removed.length})\n\nAplikacje, które ich używają, stracą kolor albo rozmiar. Build tego nie wyłapie.\n\n${list}\n\n${
        major
          ? 'Jest changeset major, więc aplikacje zatwierdzą tę wersję ręcznie.'
          : '**Co zrobić:** to pomyłka → przywróć nazwę w Figmie i zrób push. Zmiana celowa → dodaj changeset `major` z listą „stara nazwa → nowa nazwa”. Do tego czasu CI jest czerwone.'
      }`);
    }
    return;
  }
  if (!removed.length) return console.log('Nazwy tokenów: nic nie znika.');
  console.log(`Znikają nazwy tokenów (${removed.length}):\n${removed.map((n) => `  ${n}`).join('\n')}`);
  if (major) return console.log('Jest changeset major: aplikacje zatwierdzą tę wersję ręcznie.');
  console.log('::error::Znikają nazwy tokenów. Pomyłka: przywróć je w Figmie. Zmiana celowa: dodaj changeset major z listą „stara nazwa → nowa nazwa”.');
  process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
