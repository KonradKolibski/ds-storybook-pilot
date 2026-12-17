// Sprawdza przed `npm run dev`, czy wszystkie pakiety z package.json są zainstalowane.
// Po pobraniu zmian z nowym pakietem (np. dodatkiem do Storybooka) lokalny Storybook działa dalej,
// tylko bez nowej funkcji, i nikt tego nie zauważa. Wtedy trzeba uruchomić `npm install`.
import { existsSync, readFileSync } from 'node:fs';

export function missingPackages(pkg, exists) {
  return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter(
    (name) => !exists(`node_modules/${name}/package.json`),
  );
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/').replace(/^\//, '')}`) {
  const missing = missingPackages(JSON.parse(readFileSync('package.json', 'utf8')), existsSync);
  if (missing.length) {
    console.error(`Brakuje pakietów: ${missing.join(', ')}.\nUruchom \`npm install\`, a potem znowu \`npm run dev\`.`);
    process.exit(1);
  }
}
