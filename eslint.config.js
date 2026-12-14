import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import storybook from 'eslint-plugin-storybook';

// Zakaz wartości na sztywno w klasach Tailwinda, np. bg-[#fff] albo p-[12px].
// Komponenty mają używać wyłącznie tokenów z tokens/tokens.json.
const hardcoded = '/\\[(#[0-9a-fA-F]{3,8}|-?\\d+(\\.\\d+)?px|rgba?\\(|hsla?\\()/';

export default tseslint.config(
  { ignores: ['dist', 'storybook-static', 'src/styles/generated', 'worker/node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-syntax': [
        'error',
        {
          selector: `Literal[value=${hardcoded}]`,
          message: 'Wartość na sztywno w klasie Tailwinda. Użyj tokenu z tokens/tokens.json.',
        },
        {
          selector: `TemplateElement[value.raw=${hardcoded}]`,
          message: 'Wartość na sztywno w klasie Tailwinda. Użyj tokenu z tokens/tokens.json.',
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.mjs', '*.config.{js,mjs,ts}'],
    languageOptions: { globals: globals.node },
  },
  ...storybook.configs['flat/recommended'],
);
