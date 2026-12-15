import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { compile } from '@tailwindcss/node';

// Kompiluje klasy prawdziwym Tailwindem z tokenami DS, tak jak robi to aplikacja.
async function css(candidates) {
  const base = path.resolve(import.meta.dirname, '..');
  const input = '@import "tailwindcss";\n@import "./src/styles/generated/tokens.css";\n@import "./src/styles/generated/theme.css";\n';
  const compiler = await compile(input, { base, onDependency: () => {} });
  return compiler.build(candidates);
}
const rule = (out, cls) => out.match(new RegExp(`\\.${cls}\\s*\\{([^}]*)\\}`))?.[1].replace(/\s+/g, ' ').trim() ?? '';

test('max-w-* ma szerokości z Tailwinda, a odstępy z Figmy działają dalej', async () => {
  const out = await css(['max-w-xl', 'max-w-sm', 'gap-xl', 'p-xl', 'w-xl', 'min-w-5xl', 'size-lg']);
  assert.equal(rule(out, 'max-w-xl'), 'max-width: 36rem;');
  assert.equal(rule(out, 'max-w-sm'), 'max-width: 24rem;');
  assert.match(rule(out, 'gap-xl'), /gap: var\(--ds-spacing-xl\)/);
  assert.match(rule(out, 'p-xl'), /padding: var\(--ds-spacing-xl\)/);
  // Te zostają przy odstępach z Figmy, bo używają ich komponenty (Switch, Button, Badge).
  assert.match(rule(out, 'w-xl'), /width: var\(--ds-spacing-xl\)/);
  assert.match(rule(out, 'min-w-5xl'), /min-width: var\(--ds-spacing-5xl\)/);
  assert.match(rule(out, 'size-lg'), /var\(--ds-spacing-lg\)/);
});
