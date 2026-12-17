import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeTokens, slug } from './normalize-tokens.mjs';

const color = ($value) => ({ $value, $type: 'color' });
const number = ($value) => ({ $value, $type: 'number' });

// Wycinek zmiennych z pliku Figmy w układzie, w jakim importuje je Tokens Studio: zestaw „kolekcja/tryb”.
const figma = () => ({
  'border radii/shadcn': { 'radius-lg (radius)': number(10), 'out-of-scale': { 12: number(12) } },
  'theme/shadcn': { theme: { neutrals: { 900: color('{tw-raw.black}') } } },
  'raw colors/Mode 1': { 'tw-raw': { black: color('#000000') } },
  'shadcn colors/shadcn': {
    'shadcn colors': {
      general: { primary: color('{theme.neutrals.900}'), 'primary foreground': color('#ffffff') },
      focus: { 'ring error': color('{shadcn colors.general.primary foreground}') },
    },
    alpha: { black: { 'no-switch': { 'alpha-5': color('#0000000d') } } },
  },
  'shadcn colors/shadcn-dark': { 'shadcn colors': { general: { 'primary foreground': color('#111111') } } },
  'shadows/shadcn': {
    xs: { color: color('{alpha.black.no-switch.alpha-5}'), x: number(0), y: number(1), blur: number(2), spread: number(0) },
    sm: {
      color: color('{alpha.black.no-switch.alpha-5}'),
      'shadow 1': { x: number(0), y: number(1), blur: number(3), spread: number(0) },
      'shadow 2': { x2: number(0), y: number(1), blur: number(2), spread: number(-1) },
    },
  },
  'spacing/shadcn': { xs: number(8), 'out-of-scale': { '1,5': number(6) } },
  'typography/shadcn': {
    'font definitions': { 'font-family-body': { $value: 'Geist', $type: 'text' } },
    paragraph: {
      'paragraph-bold-weight': { $value: 'Semibold', $type: 'text' },
      mini: { 'font-size': number(12), 'line height': number(16) },
    },
  },
  'meta/Mode 1': { key: { $value: 'EBFDF', $type: 'text' } },
});

test('slug usuwa spacje, nawiasy i przecinki', () => {
  assert.equal(slug('primary foreground'), 'primary-foreground');
  assert.equal(slug('radius-lg (radius)'), 'radius-lg');
  assert.equal(slug('1,5'), '1-5');
  assert.throws(() => slug('()'), /nie zawiera/);
});

test('surowe nazwy z Figmy dają ścieżki używane w komponentach', () => {
  const out = normalizeTokens(figma());
  assert.equal(out.dark.color['primary-foreground'].$value, '#111111');
  assert.equal(out.light.color.primary.$value, '{theme.neutrals.900}');
  assert.equal(out.light.color['ring-error'].$value, '{color.primary-foreground}');
  assert.equal(out['theme/shadcn'].theme.neutrals[900].$value, '{raw-colors.tw-raw.black}');
  assert.deepEqual(out['border radii/shadcn'].radius.lg, { $value: '10px', $type: 'dimension' });
  assert.equal(out['spacing/shadcn'].spacing['out-of-scale']['1-5'].$value, '6px');
  const type = out['typography/shadcn'];
  assert.equal(type['font-size'].mini.$value, '12px');
  assert.equal(type['line-height'].mini.$value, '16px');
  assert.deepEqual(type['font-weight'].semibold, { $value: 'Semibold', $type: 'fontWeight' });
  assert.equal(type['font-family'].body.$type, 'fontFamily');
  assert.equal(out['meta/Mode 1'], undefined);
});

test('składa cienie z osobnych zmiennych', () => {
  const { shadow } = normalizeTokens(figma())['shadows/shadcn'];
  const c = '{color.alpha.black.no-switch.alpha-5}';
  assert.deepEqual(shadow.xs.$value, { offsetX: '0px', offsetY: '1px', blur: '2px', spread: '0px', color: c });
  assert.equal(shadow.sm.$value.length, 2);
  assert.equal(shadow.sm.$value[1].spread, '-1px');
});

test('oczyszczony plik zostaje bez zmian', () => {
  const clean = {
    core: { theme: { neutrals: { 0: color('#ffffff') } }, spacing: { 'out-of-scale': { '1-5': { $value: '6px', $type: 'dimension' } } } },
    light: { color: { primary: color('{theme.neutrals.0}') } },
    dark: { color: { primary: color('#000000') } },
  };
  assert.deepEqual(normalizeTokens(clean), clean);
});

test('czyta też starszy zapis value/type', () => {
  const out = normalizeTokens({ 'spacing/shadcn': { xs: { value: 8, type: 'number' } } });
  assert.deepEqual(out['spacing/shadcn'].spacing.xs, { $value: '8px', $type: 'dimension' });
});

test('stare zestawy obok kolekcji z Figmy dają jasny komunikat', () => {
  const mixed = { core: { spacing: { xs: number(8) } }, light: { color: { primary: color('#000000') } }, ...figma() };
  assert.throws(() => normalizeTokens(mixed), /Usuń z tokens\/tokens\.json zestawy: core, light\./);
});

test('pusty zestaw z „New empty file” jest pomijany, a pusty eksport przerywa', () => {
  assert.deepEqual(normalizeTokens({ global: {}, ...figma() }), normalizeTokens(figma()));
  assert.throws(() => normalizeTokens({ global: {} }), /nie zawiera żadnych tokenów/);
});

test('przerywa na brakującej referencji, powtórzonej nazwie i nieznanym trybie', () => {
  const ref = figma();
  ref['theme/shadcn'].theme.neutrals[900].$value = '{tw-raw.nope}';
  assert.throws(() => normalizeTokens(ref), /tw-raw\.nope/);

  const dup = figma();
  dup['spacing/shadcn']['out-of-scale']['1.5'] = number(6);
  assert.throws(() => normalizeTokens(dup), /tę samą nazwę/);

  const mode = figma();
  mode['spacing/mobile'] = mode['spacing/shadcn'];
  assert.throws(() => normalizeTokens(mode), /nieobsługiwane tryby/);
});
