// Style komponentów mają używać tokenów (zmienne --ds-* albo klasy Tailwinda), nie wartości wpisanych na sztywno.
export default {
  extends: ['stylelint-config-standard'],
  ignoreFiles: ['src/styles/generated/**', 'dist/**', 'storybook-static/**'],
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'unit-disallowed-list': ['px'],
    'import-notation': null,
    'at-rule-no-unknown': [true, { ignoreAtRules: ['theme', 'source', 'utility', 'variant', 'custom-variant', 'apply', 'layer', 'reference'] }],
  },
};
