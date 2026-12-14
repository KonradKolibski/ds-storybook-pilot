// Buduje tokeny z tokens/tokens.json (format Tokens Studio, DTCG) do:
//   src/styles/generated/tokens.css  zmienne CSS --ds-* (tryb light w :root, dark w [data-theme="dark"])
//   src/styles/generated/theme.css   mapowanie na przestrzenie nazw Tailwind v4 (@theme inline)
// Zestawy (sets) wymienione w MODES są trybami; pozostałe są wspólne dla wszystkich trybów.
import fs from 'node:fs/promises';
import path from 'node:path';
import StyleDictionary from 'style-dictionary';
import { register } from '@tokens-studio/sd-transforms';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'tokens', 'tokens.json');
const OUT = path.join(ROOT, 'src', 'styles', 'generated');
const MODES = ['light', 'dark'];
const DEFAULT_MODE = 'light';
const PREFIX = 'ds';

register(StyleDictionary);

const raw = JSON.parse(await fs.readFile(SRC, 'utf8'));
const sets = Object.keys(raw).filter((k) => !k.startsWith('$'));
const order = (raw.$metadata?.tokenSetOrder ?? sets).filter((s) => sets.includes(s));
const baseSets = order.filter((s) => !MODES.includes(s));
const modeSets = MODES.filter((m) => sets.includes(m));

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
function merge(target, source) {
  for (const [k, v] of Object.entries(source ?? {})) {
    if (isObject(v) && !('$value' in v) && isObject(target[k])) merge(target[k], v);
    else target[k] = structuredClone(v);
  }
  return target;
}

// Ścieżki tokenów zdefiniowanych w danym zestawie (żeby w [data-theme] wypisać tylko je).
function leafPaths(obj, prefix = []) {
  const out = [];
  for (const [k, v] of Object.entries(obj ?? {})) {
    if (k.startsWith('$')) continue;
    if (isObject(v) && ('$value' in v || 'value' in v)) out.push([...prefix, k].join('.'));
    else if (isObject(v)) out.push(...leafPaths(v, [...prefix, k]));
  }
  return out;
}

async function resolveTokens(mode) {
  const tokens = {};
  for (const s of baseSets) merge(tokens, raw[s]);
  if (mode) merge(tokens, raw[mode]);
  const sd = new StyleDictionary({
    tokens,
    preprocessors: ['tokens-studio'],
    platforms: { css: { transformGroup: 'tokens-studio', transforms: ['name/kebab'] } },
    log: { verbosity: 'silent', warnings: 'disabled' },
  });
  const { allTokens } = await sd.getPlatformTokens('css');
  return allTokens;
}

const cssVar = (t) => `--${PREFIX}-${t.path.join('-')}`;
const type = (t) => String(t.$type ?? t.type ?? '');
// Font z Figmy dostaje systemowy zapas na wypadek, gdy aplikacja nie załaduje pliku fontu.
const FONT_FALLBACK = 'ui-sans-serif, system-ui, sans-serif';
const value = (t) => {
  const v = String(t.$value ?? t.value);
  return /^fontFamil(y|ies)$/.test(type(t)) && !v.includes(',') ? `${v}, ${FONT_FALLBACK}` : v;
};

// Przestrzeń nazw Tailwind v4 dla tokenu albo null, jeśli token nie trafia do Tailwinda.
function tailwindName(t) {
  const [head, ...rest] = t.path;
  const ty = type(t);
  if (ty === 'color' || head === 'color') return `--color-${(head === 'color' ? rest : t.path).join('-')}`;
  if (['spacing', 'space'].includes(head) || ty === 'spacing') return `--spacing-${(head === 'spacing' || head === 'space' ? rest : t.path).join('-')}`;
  if (['radius', 'border-radius', 'borderRadius'].includes(head) || ty === 'borderRadius') return `--radius-${rest.join('-')}`;
  if (['font-size', 'fontSize', 'font-sizes', 'fontSizes'].includes(head) || ty === 'fontSizes') return `--text-${rest.join('-')}`;
  if (['line-height', 'lineHeight', 'line-heights', 'lineHeights'].includes(head) || ty === 'lineHeights') return `--leading-${rest.join('-')}`;
  if (['font-weight', 'fontWeight', 'font-weights', 'fontWeights'].includes(head) || ty === 'fontWeight' || ty === 'fontWeights') return `--font-weight-${rest.join('-')}`;
  if (['font-family', 'fontFamily', 'font-families', 'fontFamilies'].includes(head) || ty === 'fontFamily' || ty === 'fontFamilies') return `--font-${rest.join('-')}`;
  if (['shadow', 'box-shadow', 'boxShadow'].includes(head) || ty === 'boxShadow' || ty === 'shadow') return `--shadow-${rest.join('-')}`;
  return null;
}

const header = '/* Plik wygenerowany przez scripts/build-tokens.mjs z tokens/tokens.json. Nie edytuj ręcznie. */\n';

const defaultTokens = await resolveTokens(modeSets.includes(DEFAULT_MODE) ? DEFAULT_MODE : null);
let tokensCss = `${header}:root {\n${defaultTokens.map((t) => `  ${cssVar(t)}: ${value(t)};`).join('\n')}\n}\n`;

for (const mode of modeSets.filter((m) => m !== DEFAULT_MODE)) {
  const own = new Set(leafPaths(raw[mode]));
  const modeTokens = (await resolveTokens(mode)).filter((t) => own.has(t.path.join('.')));
  tokensCss += `\n[data-theme="${mode}"] {\n${modeTokens.map((t) => `  ${cssVar(t)}: ${value(t)};`).join('\n')}\n}\n`;
}

const themeLines = defaultTokens
  .map((t) => [tailwindName(t), cssVar(t)])
  .filter(([name]) => name && !name.endsWith('-'))
  .map(([name, v]) => `  ${name}: var(${v});`);
const themeCss = `${header}@theme inline {\n${themeLines.join('\n')}\n}\n`;

await fs.mkdir(OUT, { recursive: true });
await fs.writeFile(path.join(OUT, 'tokens.css'), tokensCss);
await fs.writeFile(path.join(OUT, 'theme.css'), themeCss);
console.log(`Tokeny: ${defaultTokens.length} (zestawy: ${baseSets.join(', ')}; tryby: ${modeSets.join(', ') || 'brak'})`);
