import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlaceholderIcon } from '../PlaceholderIcon';
import { StateTable, statesParameters } from '../StateTable';
import { Button } from './Button';

const variants = ['primary', 'secondary', 'outline', 'link', 'ghost', 'destructive'] as const;
const sizes = ['xs', 'sm', 'md', 'lg'] as const;

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Label' },
  argTypes: {
    variant: { control: 'select', options: variants },
    size: { control: 'inline-radio', options: sizes },
    leftIcon: { control: false },
    rightIcon: { control: false },
  },
  parameters: {
    design: { type: 'figma', url: 'https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-29720' },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: 'primary' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Outline: Story = { args: { variant: 'outline' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Destructive: Story = { args: { variant: 'destructive' } };
export const Link: Story = { args: { variant: 'link' } };

export const SizeExtraSmall: Story = { args: { size: 'xs' } };
export const SizeSmall: Story = { args: { size: 'sm' } };
export const SizeDefault: Story = { args: { size: 'md' } };
export const SizeLarge: Story = { args: { size: 'lg' } };

export const Invalid: Story = { args: { 'aria-invalid': true } };
export const Disabled: Story = { args: { disabled: true } };
export const Hover: Story = { parameters: { pseudo: { hover: true } } };
export const Focus: Story = { parameters: { pseudo: { focusVisible: true } } };
export const InvalidFocus: Story = { args: { 'aria-invalid': true }, parameters: { pseudo: { focusVisible: true } } };

export const LeftIcon: Story = { args: { variant: 'outline', leftIcon: <PlaceholderIcon /> } };
export const RightIcon: Story = { args: { variant: 'outline', rightIcon: <PlaceholderIcon /> } };
export const WithSpinner: Story = { args: { variant: 'outline', loading: true } };

/** Wszystkie stany obok siebie. */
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

/** Wszystkie rozmiary obok siebie. */
export const Sizes: Story = {
  render: (args) => (
    <StateTable rows={variants} states={sizes.map((size) => ({ name: size, props: { size } }))}>
      {(variant, props) => <Button {...args} {...props} variant={variant} />}
    </StateTable>
  ),
};
