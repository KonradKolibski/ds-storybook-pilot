// Buduje tokeny z tokens/tokens.json (format Tokens Studio, DTCG) do:
//   src/styles/generated/tokens.css  zmienne CSS --ds-* (tryb light w :root, dark w [data-theme="dark"])
//   src/styles/generated/theme.css   mapowanie na przestrzenie nazw Tailwind v4 (@theme inline)
//   src/styles/generated/token-map.json  zmienna Tailwinda → zmienna w Figmie i wartości light/dark
//                                        (zakładka „Kod komponentu” w Storybooku)
// Zestawy (sets) wymienione w MODES są trybami; pozostałe są wspólne dla wszystkich trybów.
// Surowe nazwy z Figmy czyści najpierw scripts/normalize-tokens.mjs.
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import StyleDictionary from 'style-dictionary';
import { register } from '@tokens-studio/sd-transforms';
import { normalizeTokens } from './normalize-tokens.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
// Opcjonalne argumenty do prób na innym pliku: node scripts/build-tokens.mjs <plik.json> <katalog>
const SRC = path.resolve(process.argv[2] ?? path.join(ROOT, 'tokens', 'tokens.json'));
const OUT = path.resolve(process.argv[3] ?? path.join(ROOT, 'src', 'styles', 'generated'));
const MODES = ['light', 'dark'];
const DEFAULT_MODE = 'light';
const PREFIX = 'ds';
// Grupy potrzebne tylko do rozwiązania referencji (surowa paleta z Figmy). Nie trafiają do CSS.
const INTERNAL = ['raw-colors'];

register(StyleDictionary);

const origins = new Map();
const raw = normalizeTokens(JSON.parse(await fs.readFile(SRC, 'utf8')), origins);
const sets = Object.keys(raw);
const baseSets = sets.filter((s) => !MODES.includes(s));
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
  return check(allTokens.filter((t) => !INTERNAL.includes(t.path[0])));
}

// Przerywa build zamiast zapisać CSS, który po cichu nie działa.
function check(tokens) {
  const seen = new Set();
  const errors = [];
  for (const t of tokens) {
    const name = cssVar(t);
    const v = value(t);
    if (!/^--[\w-]+$/.test(name)) errors.push(`${name}: niedozwolona nazwa zmiennej CSS`);
    if (seen.has(name)) errors.push(`${name}: dwa tokeny dają tę samą zmienną CSS`);
    if (!v.trim() || /[{}]|undefined|NaN|\[object/.test(v)) errors.push(`${name}: niepoprawna wartość „${v}”`);
    // Import z Figmy może zgubić krycie aliasu; nakładka alpha-85 byłaby wtedy pełnym kolorem.
    if (/alpha-(?!100$)\d+$/.test(name) && /^#[0-9a-f]{6}$/i.test(v)) errors.push(`${name}: brak przezroczystości (wartość ${v})`);
    seen.add(name);
  }
  if (errors.length) throw new Error(`Błędne tokeny w ${path.relative(ROOT, SRC)}:\n  ${errors.join('\n  ')}`);
  return tokens;
}

const cssVar = (t) => `--${PREFIX}-${t.path.join('-')}`;
const type = (t) => String(t.$type ?? t.type ?? '');
// Font z Figmy dostaje systemowy zapas na wypadek, gdy aplikacja nie załaduje pliku fontu.
const FONT_FALLBACK = 'ui-sans-serif, system-ui, sans-serif';
const MONO_FALLBACK = 'ui-monospace, monospace';
const value = (t) => {
  const v = String(t.$value ?? t.value);
  return /^fontFamil(y|ies)$/.test(type(t)) && !v.includes(',') ? `${v}, ${t.path.includes('monospace') ? MONO_FALLBACK : FONT_FALLBACK}` : v;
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
const defaults = new Map(defaultTokens.map((t) => [cssVar(t), value(t)]));
const modeValues = new Map(); // tryb → (zmienna --ds-* → wartość)
modeValues.set(DEFAULT_MODE, defaults);
let tokensCss = `${header}:root {\n${defaultTokens.map((t) => `  ${cssVar(t)}: ${value(t)};`).join('\n')}\n}\n`;

for (const mode of modeSets.filter((m) => m !== DEFAULT_MODE)) {
  const own = new Set(leafPaths(raw[mode]));
  // Także tokeny wspólne, które przez referencję zmieniają wartość w tym trybie (np. cień z kolorem trybu).
  const modeTokens = (await resolveTokens(mode)).filter((t) => own.has(t.path.join('.')) || value(t) !== defaults.get(cssVar(t)));
  modeValues.set(mode, new Map(modeTokens.map((t) => [cssVar(t), value(t)])));
  tokensCss += `\n[data-theme="${mode}"] {\n${modeTokens.map((t) => `  ${cssVar(t)}: ${value(t)};`).join('\n')}\n}\n`;
}

const themeLines = defaultTokens
  .map((t) => [tailwindName(t), cssVar(t)])
  .filter(([name]) => name && !name.endsWith('-'))
  .map(([name, v]) => `  ${name}: var(${v});`);
// Odstęp z Figmy o nazwie xl nadpisałby w Tailwindzie max-w-xl (36rem) wartością 24px i ścisnął stronę.
// Tailwind najpierw czyta --max-width-*, więc dla nazw wspólnych z jego szerokościami (--container-*)
// przywracamy tu wartości Tailwinda. w-*, min-w-* i size-* zostają przy odstępach z Figmy: używają ich komponenty.
const containers = new Map(
  [...(await fs.readFile(createRequire(import.meta.url).resolve('tailwindcss/theme.css'), 'utf8')).matchAll(/--container-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
);
const maxWidthLines = themeLines
  .map((line) => line.match(/^ {2}--spacing-([\w-]+):/)?.[1])
  .filter((name) => containers.has(name))
  .map((name) => `  --max-width-${name}: ${containers.get(name)};`);
const themeCss = `${header}@theme inline {\n${[...themeLines, ...maxWidthLines].join('\n')}\n}\n`;

await fs.mkdir(OUT, { recursive: true });
await fs.writeFile(path.join(OUT, 'tokens.css'), tokensCss);
await fs.writeFile(path.join(OUT, 'theme.css'), themeCss);
const tokenMap = Object.fromEntries(
  defaultTokens
    .map((t) => [tailwindName(t), t])
    .filter(([name]) => name && !name.endsWith('-'))
    .map(([name, t]) => [
      name,
      {
        css: cssVar(t),
        figma: origins.get(t.path.join('.')) ?? null,
        ...Object.fromEntries([...modeValues].map(([mode, values]) => [mode, values.get(cssVar(t)) ?? defaults.get(cssVar(t))])),
      },
    ]),
);
await fs.writeFile(path.join(OUT, 'token-map.json'), JSON.stringify(tokenMap, null, 2) + '\n');
console.log(`Tokeny: ${defaultTokens.length} (zestawy: ${baseSets.join(', ')}; tryby: ${modeSets.join(', ') || 'brak'})`);
