import type { Meta, StoryObj } from '@storybook/react-vite';
import { StateTable, statesParameters } from '../StateTable';
import { Switch } from './Switch';

const sizes = ['sm', 'md'] as const;
const values = ['unchecked', 'checked'] as const;

/**
 * Włącza albo wyłącza jedno ustawienie. Zmiana działa od razu, bez przycisku „Zapisz”.
 *
 * [Komponent w Figmie](https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-13000)
 */
const meta = {
  title: 'Components/Switch',
  component: Switch,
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
  render: (args) => (
    <StateTable rows={values} states={sizes.map((size) => ({ name: size, props: { size } }))}>
      {(value, props) => <Switch {...args} {...props} defaultChecked={value === 'checked'} />}
    </StateTable>
  ),
};

/** Focus jest tu włączony na stałe. */
export const States: Story = {
  parameters: statesParameters,
  render: (args) => (
    <StateTable
      rows={values}
      states={[
        { name: 'Default' },
        { name: 'Focus', pseudo: 'focus' },
        { name: 'Disabled', props: { disabled: true } },
      ]}
    >
      {(value, props) => <Switch {...args} {...props} defaultChecked={value === 'checked'} />}
    </StateTable>
  ),
};
