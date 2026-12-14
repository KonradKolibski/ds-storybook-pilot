import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlaceholderIcon } from '../PlaceholderIcon';
import { StateTable, statesParameters } from '../StateTable';
import { Button } from './Button';

const variants = ['primary', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;
const sizes = ['xs', 'sm', 'md', 'lg'] as const;

/**
 * Uruchamia akcję: zapis, wysłanie, otwarcie okna.
 *
 * [Komponent w Figmie](https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-29720)
 */
const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Label', variant: 'primary', size: 'md', loading: false, disabled: false },
  argTypes: {
    variant: { control: 'select', options: variants },
    size: { control: 'inline-radio', options: sizes },
    leftIcon: { control: false },
    rightIcon: { control: false },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Zmieniaj wariant, rozmiar i treść w panelu Controls. */
export const Default: Story = {};

export const Variants: Story = {
  render: (args) => (
    <div className="flex flex-wrap gap-md">
      {variants.map((variant) => (
        <Button key={variant} {...args} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <StateTable rows={variants} states={sizes.map((size) => ({ name: size, props: { size } }))}>
      {(variant, props) => <Button {...args} {...props} variant={variant} />}
    </StateTable>
  ),
};

/** Hover i Focus są tu włączone na stałe. Invalid ustawia `aria-invalid`. */
export const States: Story = {
  parameters: statesParameters,
  render: (args) => (
    <StateTable
      rows={variants}
      states={[
        { name: 'Default' },
        { name: 'Hover', pseudo: 'hover' },
        { name: 'Focus', pseudo: 'focus' },
        { name: 'Invalid', props: { 'aria-invalid': true } },
        { name: 'Invalid + Focus', pseudo: 'focus', props: { 'aria-invalid': true } },
        { name: 'Disabled', props: { disabled: true } },
      ]}
    >
      {(variant, props) => <Button {...args} {...props} variant={variant} />}
    </StateTable>
  ),
};

export const WithIcon: Story = {
  args: { variant: 'outline' },
  render: (args) => (
    <div className="flex flex-wrap gap-md">
      <Button {...args} leftIcon={<PlaceholderIcon />}>
        Left icon
      </Button>
      <Button {...args} rightIcon={<PlaceholderIcon />}>
        Right icon
      </Button>
    </div>
  ),
};

export const Loading: Story = { args: { variant: 'outline', loading: true } };
