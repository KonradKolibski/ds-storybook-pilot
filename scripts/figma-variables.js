/* global figma, __INDEX__ -- skrypt działa we wtyczce Figmy (use_figma), nie w Node */
// Tokeny prosto ze zmiennych Figmy, w formacie tokens/tokens.json (ten sam, który dawało Tokens Studio). Tylko odczyt.
// Nie wklejaj tego pliku wprost: `node scripts/figma-tokens.mjs script` wstawia w miejsce __INDEX__ odciski obecnego
// tokens.json i wypisuje gotowy kod dla use_figma. Skrypt odsyła tylko różnice, bo cały plik (ok. 110 KB) jest za duży.
// Wynik zapisz do pliku i uruchom: node scripts/figma-tokens.mjs apply <plik>.

const INDEX = __INDEX__; // { "<odcisk zestawu i nazwy>": "<odcisk tokenu>" }

// CONVERT-START (te funkcje testuje scripts/figma-tokens.test.mjs)
const hash = (s) => {
  let x = 0x811c9dc5;
  for (const c of s) {
    x ^= c.codePointAt(0);
    x = Math.imul(x, 16777619) >>> 0;
  }
  return x.toString(36);
};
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

const sets = [];
const changes = [];
const seen = new Set();
for (const c of await figma.variables.getLocalVariableCollectionsAsync()) {
  if (!c.variableIds.length) continue; // pusta kolekcja-separator, np. „---”
  const vars = [];
  for (const id of c.variableIds) vars.push(await figma.variables.getVariableByIdAsync(id));
  for (const m of c.modes) {
    const set = `${c.name}/${m.name}`;
    sets.push(set);
    for (const v of vars) {
      const token = await toToken(v, v.valuesByMode[m.modeId], aliasName);
      const key = hash(set + '\u0001' + v.name);
      seen.add(key);
      if (INDEX[key] !== hash(JSON.stringify(token))) changes.push({ set, name: v.name, token });
    }
  }
}
return { sets, changes, removed: Object.keys(INDEX).filter((k) => !seen.has(k)) };
