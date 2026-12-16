import type { Meta, StoryObj } from '@storybook/react-vite';
import { codeExample, stateTable, statesParameters } from '../storyKit';
import { Switch } from './Switch';

const sizes = ['sm', 'md', 'lg'] as const;
const values = ['unchecked', 'checked'] as const;

/**
 * Włącza albo wyłącza jedno ustawienie. Zmiana działa od razu, bez przycisku „Zapisz”.
 *
 * [Komponent w Figmie](https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-13000)
 */
const meta = {
  title: 'Components/Switch',
  component: Switch,
  // Zakładka Design: podgląd z Figmy, widoczny po zalogowaniu do Figmy z dostępem do pliku.
  parameters: { design: { type: 'figma', url: 'https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-13000' } },
  args: { 'aria-label': 'Ukryj niedostępne', size: 'md', disabled: false },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Zmieniaj rozmiar i stan w panelu Controls. */
export const Default: Story = {};

export const Sizes: Story = {
  parameters: codeExample(...sizes.map((size) => `<Switch size="${size}" aria-label="Ukryj niedostępne" />`)),
  render: (args) =>
    stateTable({
      rows: values,
      states: sizes.map((size) => ({ name: size, props: { size } })),
      render: (value, props) => <Switch {...args} {...props} defaultChecked={value === 'checked'} />,
    }),
};

/** Focus jest tu włączony na stałe. */
export const States: Story = {
  parameters: {
    ...statesParameters,
    ...codeExample(
      '// Focus działa sam, bez propsów.',
      '<Switch defaultChecked aria-label="Ukryj niedostępne" />',
      '<Switch disabled aria-label="Ukryj niedostępne" />',
    ),
  },
  render: (args) =>
    stateTable({
      rows: values,
      states: [
        { name: 'Default' },
        { name: 'Focus', pseudo: 'focus' },
        { name: 'Disabled', props: { disabled: true } },
      ],
      render: (value, props) => <Switch {...args} {...props} defaultChecked={value === 'checked'} />,
    }),
};
