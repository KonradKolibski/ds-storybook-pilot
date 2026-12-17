// Które otwarte issue „Zmieniono: …” zamyka bieżący /sync-design-system. Używa go krok 11 skilla.
// node scripts/figma-close.mjs <issues.json z `gh issue list --label figma-sync --json number,body`> [node zsynchronizowany …]
// Wypisuje linie „Closes #N” do dopisania w opisie PR „Figma sync”.
import { readFileSync } from 'node:fs';
import { closableIssues } from './figma-issue.mjs';

const [file, ...nodes] = process.argv.slice(2);
const map = JSON.parse(readFileSync('figma-map.json', 'utf8'));
const numbers = closableIssues(JSON.parse(readFileSync(file, 'utf8')), nodes, map);
console.log(numbers.map((n) => `Closes #${n}`).join('\n'));
