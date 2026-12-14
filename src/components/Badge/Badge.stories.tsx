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

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { children: 'Label' },
  argTypes: {
    variant: { control: 'select', options: variants },
    leftIcon: { control: false },
    rightIcon: { control: false },
  },
  parameters: {
    design: { type: 'figma', url: 'https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-31170' },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: 'primary' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Outline: Story = { args: { variant: 'outline' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Destructive: Story = { args: { variant: 'destructive' } };
export const Success: Story = { args: { variant: 'success' } };
export const Warning: Story = { args: { variant: 'warning' } };
export const Info: Story = { args: { variant: 'info' } };

export const LeftIcon: Story = { args: { leftIcon: <PlaceholderIcon /> } };
export const RightIcon: Story = { args: { rightIcon: <PlaceholderIcon /> } };
export const WithSpinner: Story = { args: { loading: true } };

/** Badge dostaje focus tylko wtedy, gdy jest interaktywny, stąd tabIndex. */
export const Focus: Story = { args: { tabIndex: 0 }, parameters: { pseudo: { focusVisible: true } } };

/** Wszystkie stany obok siebie. */
export const States: Story = {
  parameters: statesParameters,
  render: (args) => (
    <StateTable rows={variants} states={[{ name: 'Default' }, { name: 'Focus', pseudo: 'focus' }]}>
      {(variant) => <Badge {...args} variant={variant} tabIndex={0} />}
    </StateTable>
  ),
};
