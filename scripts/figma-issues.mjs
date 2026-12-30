// Co wpadło z Figmy: otwarte issue „Zmieniono: …” w skrócie i node'y do porównania. Krok 1 skilla /sync-design-system.
// node scripts/figma-issues.mjs               wszystkie otwarte issue; gdy ich nie ma, wszystkie komponenty z kodu
// node scripts/figma-issues.mjs <#80 | link>  tylko podane issue
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describeIssues, issueNumbers } from './figma-issue.mjs';

const map = JSON.parse(readFileSync('figma-map.json', 'utf8'));
const args = ['issue', 'list', '--label', 'figma-sync', '--state', 'open', '--limit', '100', '--json', 'number,title,body,createdAt'];
const open = JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
const wanted = issueNumbers(process.argv.slice(2));
const closed = wanted.filter((n) => !open.some((i) => i.number === n));
if (closed.length) {
  console.error(`Nie ma otwartego issue z Figmy: ${closed.map((n) => `#${n}`).join(', ')}`);
  process.exit(1);
}
console.log(describeIssues(wanted.length ? open.filter((i) => wanted.includes(i.number)) : open, map));
