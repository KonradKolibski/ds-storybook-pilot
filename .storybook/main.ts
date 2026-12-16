import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  framework: { name: '@storybook/react-vite', options: {} },
  addons: [
    '@storybook/addon-docs', // strona Docs każdego komponentu
    'storybook-addon-pseudo-states', // Hover i Focus włączone na stałe w stories (parameters.pseudo)
    '@storybook/addon-designs', // zakładka Design: komponent na żywo z Figmy (parameters.design)
  ],
  core: { disableTelemetry: true },
};

export default config;
