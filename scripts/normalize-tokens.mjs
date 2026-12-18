// Zamienia surowy eksport z Tokens Studio na nazwy, których używają komponenty.
//
// Zmienne Figmy trafiają do zestawów „kolekcja/tryb” i mają nazwy ze spacjami, nawiasami i przecinkami:
//   shadcn colors/shadcn-dark → „shadcn colors.general.primary foreground”  →  zestaw dark, color.primary-foreground
//   border radii/shadcn       → „radius-lg (radius)”                        →  radius.lg
//   spacing/shadcn            → „out-of-scale.1,5”                          →  spacing.out-of-scale.1-5
// Zestawy bez „/” w nazwie (core, light, dark) mają już docelowe ścieżki, więc zmieniają się tylko niedozwolone znaki.

// Kolekcje techniczne, które nie są tokenami.
const SKIP_COLLECTIONS = ['meta'];

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
const isToken = (v) => isObject(v) && ('$value' in v || 'value' in v);

export function slug(segment) {
  const out = segment
    .replace(/\([^)]*\)/g, ' ')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!out) throw new Error(`Nazwa „${segment}” nie zawiera liter ani cyfr, więc nie może być nazwą tokenu.`);
  return out;
}

// Reguły dla kolekcji z pliku Figmy: ścieżka po slug() → docelowa ścieżka.
const RULES = {
  'shadcn-colors': ([head, ...rest]) => {
    if (head !== 'shadcn-colors') return ['color', head, ...rest];
    return ['color', ...rest.slice(1)]; // bez grupy general / focus / sidebar
  },
  'border-radii': ([head, ...rest]) => ['radius', head.replace(/^radius-/, ''), ...rest],
  typography: (path) => {
    const prop = path.at(-1);
    if (path[0] === 'font-definitions') return ['font-family', prop.replace(/^font-family-?/, '') || 'base'];
    const weight = { 'paragraph-weight': 'regular', 'paragraph-medium-weight': 'medium', 'paragraph-bold-weight': 'semibold' }[prop];
    if (weight) return ['font-weight', weight];
    const style = (path[0] === 'paragraph' ? path.slice(1, -1) : path.slice(0, -1)).join('-');
    if (prop === 'spacing') return ['paragraph-spacing', style];
    if (/weight$/.test(prop)) return ['font-weight', prop === 'monospace-medium-weight' ? `${style}-medium` : style];
    return [prop, style];
  },
};

// Docelowy typ w zależności od przestrzeni nazw (Tokens Studio importuje liczby jako „number”, a napisy jako „text”).
const TYPES = {
  spacing: 'dimension',
  radius: 'dimension',
  'font-size': 'dimension',
  'line-height': 'dimension',
  'letter-spacing': 'dimension',
  'paragraph-spacing': 'dimension',
  'font-family': 'fontFamily',
  'font-weight': 'fontWeight',
};

const collectionOf = (set) => (set.includes('/') ? slug(set.slice(0, set.indexOf('/'))) : null);

function targetPath(collection, rawPath) {
  const path = rawPath.map(slug);
  if (!collection) return path;
  if (RULES[collection]) return RULES[collection](path);
  return path[0] === collection ? path : [collection, ...path];
}

// Tryby: kolekcja z trybem „…dark” daje zestawy light i dark. Inne kolekcje muszą mieć jeden tryb.
function targetSets(names) {
  const out = new Map();
  const byCollection = Map.groupBy(names, (n) => collectionOf(n) ?? n);
  for (const [collection, sets] of byCollection) {
    const dark = sets.filter((s) => s.includes('/') && /dark$/i.test(s));
    const other = sets.filter((s) => !dark.includes(s));
    if (dark.length > 1 || other.length > 1) {
      throw new Error(`Kolekcja „${collection}” ma nieobsługiwane tryby: ${sets.join(', ')}. Skrypt zna tylko light i dark.`);
    }
    for (const s of dark) out.set(s, 'dark');
    for (const s of other) out.set(s, dark.length ? 'light' : s);
  }
  // Zestawy z ręcznego zasilenia (core, light, dark) obok kolekcji z Figmy = te same tokeny dwa razy.
  const old = names.filter((n) => !n.includes('/'));
  if (old.length && old.length < names.length) {
    throw new Error(`Stare zestawy są pomieszane z kolekcjami z Figmy. Usuń z tokens/tokens.json zestawy: ${old.join(', ')}.`);
  }
  return out;
}

function leaves(obj, inherited, prefix = []) {
  const out = [];
  const groupType = obj.$type ?? inherited;
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('$') || !isObject(v)) continue;
    if (!isToken(v)) {
      out.push(...leaves(v, groupType, [...prefix, k]));
      continue;
    }
    const { value, type, description, ...rest } = v;
    const token = { ...rest, $value: v.$value ?? value, $type: v.$type ?? type ?? groupType };
    if (description && !token.$description) token.$description = description;
    out.push({ path: [...prefix, k], token });
  }
  return out;
}

function assign(target, path, token, source) {
  let node = target;
  for (const key of path.slice(0, -1)) {
    node = node[key] ??= {};
    if (isToken(node)) throw new Error(`Token „${source}” leży wewnątrz innego tokenu (${path.join('.')}).`);
  }
  const key = path.at(-1);
  if (key in node) throw new Error(`Dwie zmienne dają tę samą nazwę „${path.join('.')}”. Druga to „${source}”.`);
  node[key] = token;
}

// Cienie w Figmie są rozbite na x, y, blur, spread i color. Składa je w jeden token na rozmiar.
function composeShadows(items) {
  const sizes = Map.groupBy(items, ({ path }) => path[0]);
  return [...sizes].map(([size, parts]) => {
    const color = parts.find(({ path }) => path.at(-1) === 'color')?.token.$value;
    const numbers = parts.filter(({ path }) => path.at(-1) !== 'color');
    const layers = [...Map.groupBy(numbers, ({ path }) => path.slice(1, -1).join('.')).values()].map((layer) => {
      const get = (name) => {
        const part = layer.find(({ path }) => path.at(-1).replace(/\d+$/, '') === name); // „x2” w Figmie to też x
        if (!part || color === undefined) throw new Error(`Cień „${size}” nie ma pola ${part ? 'color' : name}.`);
        return withPx(part.token.$value);
      };
      return { offsetX: get('x'), offsetY: get('y'), blur: get('blur'), spread: get('spread'), color };
    });
    return { path: [size], token: { $value: layers.length === 1 ? layers[0] : layers, $type: 'shadow' } };
  });
}

const withPx = (v) => (/^-?\d*\.?\d+$/.test(String(v)) ? `${v}px` : v);

// `origins` (opcjonalna Map): wypełnia ją docelowa ścieżka → nazwa zmiennej w Figmie, np.
// color.primary → „shadcn colors/general/primary”. Używa jej build-tokens.mjs do tabeli tokenów w Storybooku.
export function normalizeTokens(raw, origins) {
  // „New empty file” w Tokens Studio może zostawić pusty zestaw bez kolekcji (np. global). Nic nie wnosi, więc go pomijamy.
  const isEmptySet = (k) => !k.includes('/') && leaves(raw[k]).length === 0;
  const all = Object.keys(raw).filter((k) => !k.startsWith('$') && !SKIP_COLLECTIONS.includes(collectionOf(k)) && !isEmptySet(k));
  if (!all.length) throw new Error('Eksport nie zawiera żadnych tokenów. Uruchom /sync-design-system tokeny jeszcze raz.');
  const listed = (raw.$metadata?.tokenSetOrder ?? []).filter((s) => all.includes(s));
  const names = [...listed, ...all.filter((s) => !listed.includes(s))];
  const setNames = targetSets(names);

  const sets = names.map((name) => {
    const collection = collectionOf(name);
    let items = leaves(raw[name]);
    if (collection === 'shadows') items = composeShadows(items);
    return { name, collection, items: items.map((i) => ({ ...i, target: targetPath(collection, i.path) })) };
  });
  sets.filter((s) => s.collection === 'shadows').forEach((s) => s.items.forEach((i) => (i.target[0] = 'shadow')));

  // Referencje używają starych nazw, więc potrzebna jest mapa: stara ścieżka → nowa.
  const renames = new Map();
  for (const { items } of sets) {
    for (const { path, target } of items) {
      const key = path.join('.');
      renames.set(key, (renames.get(key) ?? new Set()).add(target.join('.')));
    }
  }
  const renameRefs = (v, own) => {
    if (typeof v === 'string') {
      return v.replace(/\{([^{}]+)\}/g, (_, ref) => {
        const key = ref.trim();
        const found = renames.get(key);
        if (!found) throw new Error(`Referencja {${key}} wskazuje na token, którego nie ma w tokens.json.`);
        if (found.size > 1 && !own.has(key)) throw new Error(`Referencja {${key}} jest niejednoznaczna: ${[...found].join(', ')}.`);
        return `{${own.get(key) ?? [...found][0]}}`;
      });
    }
    if (Array.isArray(v)) return v.map((x) => renameRefs(x, own));
    if (isObject(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, renameRefs(x, own)]));
    return v;
  };

  const out = {};
  for (const { name, collection, items } of sets) {
    const own = new Map(items.map(({ path, target }) => [path.join('.'), target.join('.')]));
    const set = (out[setNames.get(name)] ??= {});
    for (const { path, token, target } of items) {
      const next = renameRefs(token, own);
      const type = collection && TYPES[target[0]];
      if (type) next.$type = type;
      if (type === 'dimension') next.$value = withPx(next.$value);
      assign(set, target, next, `${name} → ${path.join('/')}`);
      if (origins && collection && !origins.has(target.join('.'))) {
        const variable = path.join('/');
        const group = name.slice(0, name.indexOf('/'));
        origins.set(target.join('.'), variable.startsWith(group) ? variable : `${group} / ${variable}`);
      }
    }
  }
  return out;
}
