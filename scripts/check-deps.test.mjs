import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missingPackages } from './check-deps.mjs';

test('check-deps: wypisuje pakiety z package.json, których nie ma w node_modules', () => {
  const pkg = { dependencies: { react: '^19' }, devDependencies: { '@storybook/addon-designs': '^13', vite: '^7' } };
  const installed = new Set(['node_modules/react/package.json', 'node_modules/vite/package.json']);
  assert.deepEqual(missingPackages(pkg, (p) => installed.has(p)), ['@storybook/addon-designs']);
});
