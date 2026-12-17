import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { applyChanges, entries, figmaScript, index, loadConvert } from './figma-tokens.mjs';

const json = JSON.parse(fs.readFileSync('tokens/tokens.json', 'utf8'));
const { toToken } = loadConvert();
const names = { 'v:white': 'theme/neutrals/0' };
const aliasName = async (id) => names[id];

test('konwersja zmiennych Figmy daje tokeny jak w tokens.json (przypadki z prawdziwego pliku)', async () => {
  const alias = { type: 'VARIABLE_ALIAS', id: 'v:white' };
  assert.deepEqual(await toToken({ resolvedType: 'COLOR', scopes: ['ALL_SCOPES'] }, { r: 1, g: 1, b: 1, a: 1 }), { $type: 'color', $value: '#ffffff' });
  // Alias z przezroczystością: Figma trzyma procenty, Tokens Studio ułamek.
  assert.deepEqual(
    await toToken({ resolvedType: 'COLOR', scopes: ['FRAME_FILL'] }, { color: alias, opacity: 0.009999999776482582 }, aliasName),
    { $extensions: { 'com.figma.scopes': ['FRAME_FILL'] }, $type: 'color', $value: 'rgba({theme.neutrals.0}, 0.0001)' },
  );
  assert.equal((await toToken({ resolvedType: 'COLOR', scopes: [] }, { color: alias, opacity: 3.33 }, aliasName)).$value, 'rgba({theme.neutrals.0}, 0.0333)');
  assert.deepEqual(await toToken({ resolvedType: 'STRING', scopes: ['FONT_STYLE'] }, 'Medium'), {
    $extensions: { 'com.figma.scopes': ['FONT_STYLE'] },
    $type: 'fontWeights',
    $value: 'Medium',
  });
  assert.equal((await toToken({ resolvedType: 'FLOAT', scopes: ['LETTER_SPACING'] }, -1.5)).$value, '-1.5px');
  assert.equal((await toToken({ resolvedType: 'COLOR', scopes: ['ALL_SCOPES'], description: 'Tło' }, alias, aliasName)).$description, 'Tło');
});

test('odciski: jeden na token, klucze się nie powtarzają, kod dla Figmy mieści się w limicie use_figma', () => {
  const all = entries(json);
  assert.equal(Object.keys(index(json)).length, all.length);
  assert.ok(figmaScript(json).length < 50000, 'use_figma przyjmuje do 50 000 znaków kodu');
  assert.match(figmaScript(json), /const INDEX = \{"/);
});

test('bez różnic plik zostaje bajt w bajt', () => {
  const { json: out, log } = applyChanges(json, { changes: [], removed: [] });
  assert.equal(log.length, 0);
  assert.equal(JSON.stringify(out, null, 2), fs.readFileSync('tokens/tokens.json', 'utf8'));
});

test('zmiana, nowy token, usunięty token i nowy zestaw', () => {
  const removed = entries(json).find((e) => e.set === 'spacing/shadcn' && e.name === '3xs');
  const primary = json['shadcn colors/shadcn']['shadcn colors'].general.primary;
  const { json: out, log } = applyChanges(json, {
    changes: [
      { set: 'shadcn colors/shadcn', name: 'shadcn colors/general/primary', token: { ...primary, $value: '{tw-raw.red.500}' } },
      { set: 'spacing/shadcn', name: 'nowa/grupa', token: { $type: 'dimension', $value: '6px' } },
      { set: 'motion/shadcn', name: 'fast', token: { $type: 'dimension', $value: '150px' } },
      // Token bez zmian (np. po literówce w odcisku) nie trafia do listy.
      { set: 'spacing/shadcn', name: 'xs', token: json['spacing/shadcn'].xs },
    ],
    removed: [removed.key, 'nieznany-klucz'],
  });
  assert.equal(out['shadcn colors/shadcn']['shadcn colors'].general.primary.$value, '{tw-raw.red.500}');
  assert.equal(out['spacing/shadcn'].nowa.grupa.$value, '6px');
  assert.equal(out['spacing/shadcn']['3xs'], undefined);
  assert.ok(out.$metadata.tokenSetOrder.includes('motion/shadcn'));
  assert.deepEqual(Object.keys(out['spacing/shadcn']).slice(0, 2), ['2xs', 'xs'], 'kolejność istniejących tokenów bez zmian');
  assert.equal(log.length, 5);
  assert.match(log.join('\n'), /zmieniony: shadcn colors\/shadcn → shadcn colors\/general\/primary: \{rtx-raw\.blueBell\.900\} → \{tw-raw\.red\.500\}/);
});
