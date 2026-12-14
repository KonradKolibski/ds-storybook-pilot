import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlaceholderIcon } from '../PlaceholderIcon';
import { StateTable, statesParameters } from '../StateTable';
import { Badge } from './Badge';

const variants = [
  'primary',
  'secondary',
  'outline',
  'ghost',
  'destructive',
  'success',
  'warning',
  'info',
] as const;

/**
 * Krótka etykieta statusu albo kategorii.
 *
 * [Komponent w Figmie](https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-31170)
 */
const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { children: 'Label', variant: 'primary', loading: false },
  argTypes: {
    variant: { control: 'select', options: variants },
    leftIcon: { control: false },
    rightIcon: { control: false },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Zmieniaj wariant i treść w panelu Controls. */
export const Default: Story = {};

export const Variants: Story = {
  render: (args) => (
    <div className="flex flex-wrap gap-md">
      {variants.map((variant) => (
        <Badge key={variant} {...args} variant={variant}>
          {variant}
        </Badge>
      ))}
    </div>
  ),
};

/** Focus jest tu włączony na stałe. W aplikacji działa, gdy odznaka ma `tabIndex`. */
export const States: Story = {
  parameters: statesParameters,
  render: (args) => (
    <StateTable rows={variants} states={[{ name: 'Default' }, { name: 'Focus', pseudo: 'focus' }]}>
      {(variant) => <Badge {...args} variant={variant} tabIndex={0} />}
    </StateTable>
  ),
};

export const WithIcon: Story = {
  render: (args) => (
    <div className="flex flex-wrap gap-md">
      <Badge {...args} leftIcon={<PlaceholderIcon />}>
        Left icon
      </Badge>
      <Badge {...args} rightIcon={<PlaceholderIcon />}>
        Right icon
      </Badge>
    </div>
  ),
};

export const Loading: Story = { args: { loading: true } };
