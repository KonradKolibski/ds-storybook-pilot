// Jedna stała lista pytań do designera: issue „Pytania do designera” z etykietą `pytania`.
// Dzięki niej pytanie nie ginie po merge'u PR, a sync nie pyta drugi raz o to samo.
// Numer issue jest w figma-map.json (`questionsIssue`): wyszukiwanie po etykiecie odświeża się na GitHubie z opóźnieniem,
// więc dwa szybkie `add` zakładały dwa issue.
//
// CLI (wymaga `gh`):
//   node scripts/figma-questions.mjs list                                    otwarte i czekające na zmianę w Figmie
//   node scripts/figma-questions.mjs add <Komponent> "<pytanie>"             nowe pytanie, dostaje kolejny numer
//   node scripts/figma-questions.mjs answer <P1> "<odpowiedź>" [--figma]     zamyka; --figma = czeka na zmianę w Figmie
//   node scripts/figma-questions.mjs close <P1> ["<powód>"]                  np. zmiana w Figmie już jest
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export const TITLE = 'Pytania do designera';
export const LABEL = 'pytania';
const SECTIONS = { open: 'Czeka na odpowiedź', figma: 'Czeka na zmianę w Figmie', closed: 'Zamknięte' };
const SEP = ' · ';
const clean = (s) => s.replace(/\s+/g, ' ').replaceAll(SEP, ', ').trim();

/** Treść issue → [{ id, component, text, date, answer?, status }]. Ręcznie odhaczone pytanie liczy się jako zamknięte. */
export function parse(body) {
  const list = [];
  let status = 'open';
  for (const line of body.split(/\r?\n/)) {
    const heading = Object.entries(SECTIONS).find(([, title]) => line.trim() === `## ${title}`);
    if (heading) status = heading[0];
    const m = line.match(/^- \[([ xX])\] \*\*(P\d+)\*\* (.+)$/);
    if (!m) continue;
    const [component, text, date, answer] = m[3].split(SEP);
    list.push({ id: m[2], component, text, date, ...(answer && { answer }), status: m[1] === ' ' ? status : 'closed' });
  }
  return list;
}

export function render(list) {
  const line = (q) => `- [${q.status === 'closed' ? 'x' : ' '}] **${q.id}** ${[q.component, q.text, q.date, q.answer].filter(Boolean).join(SEP)}`;
  const section = (status) => [`## ${SECTIONS[status]}`, '', ...(list.some((q) => q.status === status) ? list.filter((q) => q.status === status).map(line) : ['Nic.']), ''];
  return [
    'Stała lista pytań z `/sync-design-system`. Odpowiadaj w czacie Claude Code (np. „P1: tak”), agent zapisze odpowiedź tutaj. Tego issue nie zamykamy.',
    '',
    ...section('open'),
    ...section('figma'),
    ...section('closed'),
  ].join('\n');
}

const find = (list, id) => {
  const q = list.find((x) => x.id === id.toUpperCase());
  if (!q) throw new Error(`Nie ma pytania ${id}.`);
  return q;
};

/** Dodaje pytanie. To samo pytanie o ten sam komponent nie trafia na listę drugi raz, także gdy jest już zamknięte. */
export function add(list, component, text, date) {
  const same = list.find((q) => q.component === clean(component) && q.text.toLowerCase() === clean(text).toLowerCase());
  if (same) return { list, question: same, added: false };
  const id = `P${Math.max(0, ...list.map((q) => Number(q.id.slice(1)))) + 1}`;
  const question = { id, component: clean(component), text: clean(text), date, status: 'open' };
  return { list: [...list, question], question, added: true };
}

export function answer(list, id, text, { figma = false } = {}) {
  const q = find(list, id);
  return list.map((x) => (x === q ? { ...q, answer: `Odpowiedź: ${clean(text)}`, status: figma ? 'figma' : 'closed' } : x));
}

export function close(list, id, reason) {
  const q = find(list, id);
  return list.map((x) => (x === q ? { ...q, ...(reason && { answer: [q.answer, clean(reason)].filter(Boolean).join(' ') }), status: 'closed' } : x));
}

/** Tekst do czatu: tylko to, co jeszcze czeka. */
export function describe(list) {
  const out = [];
  for (const status of ['open', 'figma']) {
    const items = list.filter((q) => q.status === status);
    if (items.length) out.push(`${SECTIONS[status]}:`, ...items.map((q) => `${q.id} ${q.component}: ${q.text}${q.answer ? ` (${q.answer})` : ''} [od ${q.date}]`));
  }
  return out.join('\n') || 'Brak otwartych pytań.';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const gh = (args, input) => execFileSync('gh', args, { encoding: 'utf8', input });
  const [cmd, ...rest] = process.argv.slice(2);
  const figma = rest.includes('--figma');
  const [a, b] = rest.filter((x) => x !== '--figma');
  const map = JSON.parse(fs.readFileSync('figma-map.json', 'utf8'));
  const issue = map.questionsIssue;
  const list = issue ? parse(JSON.parse(gh(['issue', 'view', String(issue), '--json', 'body'])).body) : [];
  const save = (next) => {
    if (issue) gh(['issue', 'edit', String(issue), '--body-file', '-'], render(next));
    else {
      gh(['label', 'create', LABEL, '--color', 'FBCA04', '--description', 'Stała lista pytań do designera', '--force']);
      const url = gh(['issue', 'create', '--title', TITLE, '--label', LABEL, '--body-file', '-'], render(next)).trim();
      const { fileKey, ...others } = map;
      fs.writeFileSync('figma-map.json', JSON.stringify({ fileKey, questionsIssue: Number(url.split('/').pop()), ...others }, null, 2) + '\n');
      console.log(url);
    }
  };
  if (cmd === 'list') console.log(describe(list));
  else if (cmd === 'add' && a && b) {
    const r = add(list, a, b, new Date().toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }));
    if (r.added) save(r.list);
    console.log(r.added ? `Dodane: ${r.question.id}` : `Już jest na liście: ${r.question.id}${r.question.answer ? ` (${r.question.answer})` : ''}`);
  } else if (cmd === 'answer' && a && b) {
    save(answer(list, a, b, { figma }));
    console.log(`${a}: zapisane${figma ? ', czeka na zmianę w Figmie' : ''}`);
  } else if (cmd === 'close' && a) {
    save(close(list, a, b));
    console.log(`${a}: zamknięte`);
  } else {
    console.error('Użycie: node scripts/figma-questions.mjs list | add <Komponent> "<pytanie>" | answer <P1> "<odpowiedź>" [--figma] | close <P1> ["<powód>"]');
    process.exit(1);
  }
}
