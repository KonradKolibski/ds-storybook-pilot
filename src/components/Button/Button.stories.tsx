import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlaceholderIcon } from '../PlaceholderIcon';
import { Button } from './Button';

const variants = ['primary', 'secondary', 'outline', 'link', 'ghost', 'destructive'] as const;
const sizes = ['md', 'sm', 'lg', 'xs'] as const;

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Label' },
  argTypes: {
    variant: { control: 'select', options: variants },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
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

export const LeftIcon: Story = { args: { variant: 'outline', leftIcon: <PlaceholderIcon /> } };
export const RightIcon: Story = { args: { variant: 'outline', rightIcon: <PlaceholderIcon /> } };
export const WithSpinner: Story = { args: { variant: 'outline', loading: true } };

/** Zestawienie do porównania z Figmą: wiersze = wariant i stan, kolumny = rozmiar. */
export const Matrix: Story = {
  render: (args) => (
    <div className="inline-grid grid-cols-4 items-start gap-xl">
      {variants.flatMap((variant) =>
        [{}, { 'aria-invalid': true }, { disabled: true }].flatMap((state, i) =>
          sizes.map((size) => (
            <div key={`${variant}-${i}-${size}`}>
              <Button {...args} {...state} variant={variant} size={size} />
            </div>
          )),
        ),
      )}
    </div>
  ),
};
