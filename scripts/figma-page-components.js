/* global figma -- skrypt działa we wtyczce Figmy (use_figma), nie w Node */
// Lista komponentów głównych na stronie Figmy (albo w ramce lub sekcji) dla /sync-design-system z linkiem do strony.
// Uruchamiaj przez use_figma (tylko odczyt), podmieniając __NODE_ID__ na node z linku (strona, sekcja albo ramka).
// Linki do komponentów z figma-map.json tego nie potrzebują: od razu porównuje je scripts/figma-snapshots.mjs.
// Zwraca [{ id, name, type, key, path }]: zestawy wariantów i pojedyncze komponenty (nie warianty w zestawie,
// nie instancje). `path` to nazwy ramek i sekcji nad komponentem, po nich figma-plan.mjs rozpoznaje przykłady.
// Wynik oceniaj przez: node scripts/figma-plan.mjs <plik z wynikiem>.

const root = await figma.getNodeByIdAsync('__NODE_ID__');
let page = root;
while (page && page.type !== 'PAGE') page = page.parent;
if (page) await figma.setCurrentPageAsync(page);
const scope = root.type === 'DOCUMENT' ? page : root;

const found = scope.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] });
const list = [];
for (const n of found) {
  if (n.type === 'COMPONENT' && n.parent?.type === 'COMPONENT_SET') continue; // wariant zestawu
  const path = [];
  for (let p = n.parent; p && p.type !== 'PAGE'; p = p.parent) path.unshift(p.name);
  list.push({ id: n.id, name: n.name, type: n.type, key: n.key, path });
}
return list;
