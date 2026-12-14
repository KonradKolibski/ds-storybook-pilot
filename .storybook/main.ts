import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  framework: { name: '@storybook/react-vite', options: {} },
  // Włącza na stałe Hover i Focus w stories (parameters.pseudo).
  addons: ['storybook-addon-pseudo-states'],
  core: { disableTelemetry: true },
};

export default config;
