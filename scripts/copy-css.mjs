// Kopiuje wygenerowane pliki tokenów do dist/, żeby aplikacje mogły je importować:
//   @konradkolibski/ds-pilot/tokens.css  zmienne --ds-* (light + dark)
//   @konradkolibski/ds-pilot/theme.css   mapowanie tokenów na Tailwind v4 (dla Tailwinda w aplikacji)
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
for (const file of ['tokens.css', 'theme.css']) {
  await fs.copyFile(path.join(ROOT, 'src/styles/generated', file), path.join(ROOT, 'dist', file));
}
console.log('Skopiowano tokens.css i theme.css do dist/');
