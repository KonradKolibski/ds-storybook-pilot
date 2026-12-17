// Tabela „klasa → token Figmy → wartość” dla zakładki „Kod komponentu” w Storybooku.
// Czyta klasy Tailwinda z kodu komponentu i dopasowuje je do src/styles/generated/token-map.json.
// Bez zależności od Node: importuje go też Storybook (.storybook/component-code.tsx).

// Przedrostek klasy → przestrzenie nazw zmiennych Tailwinda, sprawdzane po kolei.
const PREFIXES = [
  ['inset-ring', ['color']],
  ['ring-offset', ['color']],
  ['bg', ['color']],
  ['from', ['color']],
  ['via', ['color']],
  ['to', ['color']],
  ['ring', ['color']],
  ['border', ['color']],
  ['outline', ['color']],
  ['divide', ['color']],
  ['fill', ['color']],
  ['stroke', ['color']],
  ['decoration', ['color']],
  ['caret', ['color']],
  ['accent', ['color']],
  ['placeholder', ['color']],
  ['text', ['text', 'color']],
  ['leading', ['leading']],
  ['font', ['font-weight', 'font']],
  ['shadow', ['shadow', 'color']],
  ['rounded', ['radius']],
  ['rounded-t', ['radius']],
  ['rounded-b', ['radius']],
  ['rounded-l', ['radius']],
  ['rounded-r', ['radius']],
  ['rounded-tl', ['radius']],
  ['rounded-tr', ['radius']],
  ['rounded-bl', ['radius']],
  ['rounded-br', ['radius']],
  ...[
    'p',
    'px',
    'py',
    'pt',
    'pr',
    'pb',
    'pl',
    'ps',
    'pe',
    'm',
    'mx',
    'my',
    'mt',
    'mr',
    'mb',
    'ml',
    'ms',
    'me',
    'gap',
    'gap-x',
    'gap-y',
    'space-x',
    'space-y',
    'w',
    'h',
    'size',
    'min-w',
    'min-h',
    'max-w',
    'max-h',
    'inset',
    'inset-x',
    'inset-y',
    'top',
    'right',
    'bottom',
    'left',
    'start',
    'end',
    'translate',
    'translate-x',
    'translate-y',
    'basis',
    'scroll-m',
    'scroll-p',
  ].map((p) => [p, ['spacing']]),
].sort((a, b) => b[0].length - a[0].length); // najdłuższy przedrostek pierwszy (inset-ring przed inset)

/** Klasy z napisów w kodzie (bez importów i komentarzy), w kolejności pierwszego wystąpienia. */
export function classesIn(source) {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/^import .*$/gm, '');
  const out = new Set();
  for (const [, , text] of code.matchAll(/(['"`])((?:(?!\1)[^\\]|\\.)*)\1/g)) {
    for (const word of text.split(/\s+/)) if (/^[!-]?[a-z][\w:/.\-[\]*&>]*$/.test(word)) out.add(word);
  }
  return [...out];
}

/** Klasa (z wariantami, np. `hover:bg-primary/90`) → { utility, variable } albo null, gdy to nie token. */
export function tokenFor(cls, map) {
  const utility = cls.split(':').at(-1).replace(/^[!-]/, '').replace(/!$/, '');
  const value = utility.replace(/\/\d+$/, '');
  for (const [prefix, spaces] of PREFIXES) {
    if (!value.startsWith(prefix + '-')) continue;
    const name = value.slice(prefix.length + 1);
    for (const space of spaces) {
      const variable = `--${space}-${name}`;
      if (map[variable]) return { utility, variable };
    }
  }
  return null;
}

/** Wiersze tabeli: jeden na zmienną, z klasami, które jej używają. */
export function tokenRows(source, map) {
  const rows = new Map();
  for (const cls of classesIn(source)) {
    const found = tokenFor(cls, map);
    if (!found) continue;
    const row = rows.get(found.variable) ?? { variable: found.variable, ...map[found.variable], classes: [] };
    if (!row.classes.includes(found.utility)) row.classes.push(found.utility);
    rows.set(found.variable, row);
  }
  return [...rows.values()];
}
