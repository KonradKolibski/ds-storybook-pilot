// Plan dla /sync-design-system z linkiem do strony albo kilkoma linkami: co utworzyć, co sprawdzić diffem, co pominąć.
// Wejście: lista z scripts/figma-page-components.js (use_figma). Komponenty z figma-map.json idą do sprawdzenia
// diffem ze zrzutem, nowe do utworzenia. Jedno uruchomienie tworzy najwyżej LIMIT nowych komponentów, reszta idzie
// do gotowej komendy na następny raz, bo przy dłuższej liście agentowi kończy się kontekst. Sprawdzanie nie ma limitu:
// jedno wywołanie use_figma porównuje wszystkie znane komponenty naraz.
// CLI: node scripts/figma-plan.mjs <lista.json> [fileKey]

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export const LIMIT = 5;

// Ramki i sekcje z przykładami użycia. Komponenty w nich to zwykle demo, nie część biblioteki.
// Całe słowa: „Obra Autodocs” to nazwa ramki z komponentem, nie przykład.
const EXAMPLES = /(^|[^\p{L}])(examples?|usage|docs?|playground|przykład\p{L}*|showcase|demo)($|[^\p{L}])/iu;

/** Dzieli listę komponentów ze strony Figmy na: utworzę, sprawdzę diffem, pominięte i następną porcję. */
export function planComponents(list, map, limit = LIMIT) {
  const known = (c) =>
    map.components.find(
      (m) => m.figmaNodeId === c.id || (c.key && m.componentSetKey === c.key) || m.name.toLowerCase() === cleanName(c.name).toLowerCase(),
    );
  const skipped = [];
  const queue = [];
  for (const c of list) {
    if (/^[._]/.test(c.name)) skipped.push({ ...c, reason: 'prywatny' });
    else if (c.path.some((p) => EXAMPLES.test(p))) skipped.push({ ...c, reason: 'przykłady' });
    else {
      const m = known(c);
      queue.push(m ? { ...c, action: 'sprawdzę', source: m.source } : { ...c, action: 'utworzę' });
    }
  }
  const check = queue.filter((c) => c.action === 'sprawdzę');
  const create = queue.filter((c) => c.action === 'utworzę');
  return { now: [...check, ...create.slice(0, limit)], later: create.slice(limit), skipped };
}

/** Nazwa zestawu bez dopisku biblioteki, np. „Button - Nova” → „Button”. */
export function cleanName(name) {
  return name.replace(/\s+-\s+\w+$/, '').trim();
}

export const link = (fileKey, id) => `https://www.figma.com/design/${fileKey}/?node-id=${id.replace(':', '-')}`;

/** Tekst do pokazania designerowi przed startem. */
export function describePlan(plan, fileKey) {
  const line = (c) => `- ${c.name}${c.source ? ` (\`${c.source}\`)` : ''}`;
  const out = [];
  const create = plan.now.filter((c) => c.action === 'utworzę');
  const check = plan.now.filter((c) => c.action === 'sprawdzę');
  if (check.length) out.push('Sprawdzę diffem i zaktualizuję, jeśli coś się zmieniło:', ...check.map(line));
  if (create.length) out.push('Utworzę (nowy komponent, changeset minor):', ...create.map(line));
  if (plan.skipped.length) out.push('Pominięte:', ...plan.skipped.map((c) => `- ${c.name} (${c.reason})`));
  if (plan.later.length) {
    out.push(
      `Na następny raz (limit ${LIMIT} nowych na uruchomienie), komenda:`,
      `/sync-design-system ${plan.later.map((c) => link(fileKey, c.id)).join(' ')}`,
    );
  }
  return out.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const map = JSON.parse(fs.readFileSync('figma-map.json', 'utf8'));
  console.log(describePlan(planComponents(list, map), process.argv[3] ?? map.fileKey));
}
