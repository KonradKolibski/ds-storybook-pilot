/* global figma, __BUCKETS__, __INDEX__ -- skrypt działa we wtyczce Figmy (use_figma), nie w Node */
// Tokeny prosto ze zmiennych Figmy, w formacie tokens/tokens.json (ten sam, który dawało Tokens Studio). Tylko odczyt.
// Nie wklejaj tego pliku wprost: `node scripts/figma-tokens.mjs script` wstawia odciski obecnego tokens.json i wypisuje
// skrócony kod dla use_figma. Tokeny są podzielone na koszyki, a odcisk ma cały koszyk, nie każdy token: agent przepisuje
// ok. 1 KB zamiast 15 KB. Z Figmy wracają tokeny z koszyków, w których coś się zmieniło, a `apply` odrzuca te bez zmian.
// Wynik zapisz do pliku i uruchom: node scripts/figma-tokens.mjs apply <plik>.

// Odcisk każdego koszyka.
const BUCKETS = __BUCKETS__.split(',');
// null albo, w drugim podejściu, { "<odcisk zestawu i nazwy>": "<odcisk tokenu>" } dla podanych koszyków.
const INDEX = __INDEX__;
// Więcej znaków w odpowiedzi = wynik `retry`: drugie podejście z odciskami tokenów z tych koszyków.
const LIMIT = 12000;

// CONVERT-START (te funkcje testuje scripts/figma-tokens.test.mjs)
const hash = (s) => {
  let x = 0x811c9dc5;
  for (const c of s) {
    x ^= c.codePointAt(0);
    x = Math.imul(x, 16777619) >>> 0;
  }
  return x.toString(36);
};
const bucketOf = (key, count) => parseInt(key, 36) % count;
const bucketHash = (list) => hash([...list].sort().join());
const hx = (n) => Math.round(n * 255).toString(16).padStart(2, '0');
const num = (n) => String(Math.round(n * 10000) / 10000);
const ref = (name) => '{' + name.split('/').join('.') + '}';

// Wartość zmiennej w jednym trybie → $value. aliasName(id) zwraca nazwę zmiennej, na którą wskazuje alias.
async function toValue(type, x, aliasName) {
  if (x && x.type === 'VARIABLE_ALIAS') return ref(await aliasName(x.id));
  if (type === 'COLOR' && x && x.color) {
    // Alias z przezroczystością. Figma trzyma ją w procentach (5 = 5%), Tokens Studio jako ułamek.
    const base = x.color.type === 'VARIABLE_ALIAS' ? ref(await aliasName(x.color.id)) : '#' + hx(x.color.r) + hx(x.color.g) + hx(x.color.b);
    return `rgba(${base}, ${num(x.opacity / 100)})`;
  }
  if (type === 'COLOR') {
    const a = x.a ?? 1;
    // Kolor z przezroczystością bez aliasu: w pliku jeszcze takiego nie ma, format #rrggbbaa przyjęty bez porównania z Tokens Studio.
    return '#' + hx(x.r) + hx(x.g) + hx(x.b) + (a === 1 ? '' : hx(a));
  }
  if (type === 'FLOAT') return num(x) + 'px';
  return x;
}

// Zmienna Figmy w jednym trybie → token w kolejności pól jak w Tokens Studio.
async function toToken(v, x, aliasName) {
  let $type = { COLOR: 'color', FLOAT: 'dimension', STRING: 'text', BOOLEAN: 'boolean' }[v.resolvedType];
  if (v.resolvedType === 'STRING' && v.scopes.includes('FONT_STYLE')) $type = 'fontWeights';
  const token = {};
  if (!v.scopes.includes('ALL_SCOPES')) token.$extensions = { 'com.figma.scopes': [...v.scopes] };
  token.$type = $type;
  token.$value = await toValue(v.resolvedType, x, aliasName);
  if (v.description) token.$description = v.description;
  return token;
}
// CONVERT-END

const names = {};
const aliasName = async (id) => (names[id] ??= (await figma.variables.getVariableByIdAsync(id))?.name ?? '?' + id);

const all = [];
const buckets = BUCKETS.map(() => []);
for (const c of await figma.variables.getLocalVariableCollectionsAsync()) {
  // Pusta kolekcja-separator, np. „---”.
  if (!c.variableIds.length) continue;
  const vars = [];
  for (const id of c.variableIds) vars.push(await figma.variables.getVariableByIdAsync(id));
  for (const m of c.modes) {
    const set = `${c.name}/${m.name}`;
    for (const v of vars) {
      const token = await toToken(v, v.valuesByMode[m.modeId], aliasName);
      const key = hash(set + '\u0001' + v.name);
      const h = hash(JSON.stringify(token));
      const b = bucketOf(key, BUCKETS.length);
      buckets[b].push(key + h);
      all.push({ b, key, h, v, hidden: c.hiddenFromPublishing || v.hiddenFromPublishing, out: { set, name: v.name, token } });
    }
  }
}
const changed = BUCKETS.flatMap((h, i) => (h === bucketHash(buckets[i]) ? [] : [i]));
const list = all.filter((t) => changed.includes(t.b) && INDEX?.[t.key] !== t.h);
const changes = [];
for (const t of list) changes.push(!t.hidden && (await t.v.getPublishStatusAsync()) !== 'CURRENT' ? { ...t.out, draft: true } : t.out);
if (!INDEX && JSON.stringify(changes).length > LIMIT) return { retry: changed };
const seen = new Set(all.map((t) => t.key));
// `count` pozwala sprawdzić, czy przy zapisywaniu wyniku nic nie wypadło.
return { count: all.length, buckets: changed, changes, ...(INDEX && { removed: Object.keys(INDEX).filter((k) => !seen.has(k)) }) };
