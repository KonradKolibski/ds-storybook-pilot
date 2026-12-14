import type { Preview } from '@storybook/react-vite';
// Geist = font z Figmy. Paczka go nie zawiera: aplikacja ładuje go sama.
import '@fontsource/geist/400.css';
import '@fontsource/geist/500.css';
import '@fontsource/geist/600.css';
import './preview.css';

// Przełącznik trybu light/dark w pasku Storybooka: ustawia data-theme na <html>,
// tak jak robią to aplikacje korzystające z tokens.css.
const preview: Preview = {
  tags: ['autodocs'],
  globalTypes: {
    theme: {
      description: 'Tryb tokenów',
      toolbar: {
        title: 'Tryb',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, context) => {
      document.documentElement.dataset.theme = String(context.globals.theme ?? 'light');
      return Story();
    },
  ],
  parameters: {
    controls: { expanded: true },
  },
};

export default preview;
