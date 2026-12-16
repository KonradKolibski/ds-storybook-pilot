import type { Meta, StoryObj } from '@storybook/react-vite';
import { codeExample, placeholderIcon, stateTable, statesParameters } from '../storyKit';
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
  // Zakładka Design: podgląd z Figmy, widoczny po zalogowaniu do Figmy z dostępem do pliku.
  parameters: { design: { type: 'figma', url: 'https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-29720' } },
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
  parameters: codeExample(...variants.map((variant) => `<Button variant="${variant}">Label</Button>`)),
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
  parameters: codeExample(...sizes.map((size) => `<Button size="${size}">Label</Button>`)),
  render: (args) =>
    stateTable({
      rows: variants,
      states: sizes.map((size) => ({ name: size, props: { size } })),
      render: (variant, props) => <Button {...args} {...props} variant={variant} />,
    }),
};

/** Hover i Focus są tu włączone na stałe. Invalid ustawia `aria-invalid`. */
export const States: Story = {
  parameters: {
    ...statesParameters,
    ...codeExample(
      '// Hover i Focus działają same, bez propsów.',
      '<Button aria-invalid>Label</Button>',
      '<Button disabled>Label</Button>',
    ),
  },
  render: (args) =>
    stateTable({
      rows: variants,
      states: [
        { name: 'Default' },
        { name: 'Hover', pseudo: 'hover' },
        { name: 'Focus', pseudo: 'focus' },
        { name: 'Invalid', props: { 'aria-invalid': true } },
        { name: 'Invalid + Focus', pseudo: 'focus', props: { 'aria-invalid': true } },
        { name: 'Disabled', props: { disabled: true } },
      ],
      render: (variant, props) => <Button {...args} {...props} variant={variant} />,
    }),
};

export const WithIcon: Story = {
  parameters: codeExample(
    '<Button variant="outline" leftIcon={<Icon />}>Label</Button>',
    '<Button variant="outline" rightIcon={<Icon />}>Label</Button>',
  ),
  args: { variant: 'outline' },
  render: (args) => (
    <div className="flex flex-wrap gap-md">
      <Button {...args} leftIcon={placeholderIcon}>
        Left icon
      </Button>
      <Button {...args} rightIcon={placeholderIcon}>
        Right icon
      </Button>
    </div>
  ),
};

export const Loading: Story = { args: { variant: 'outline', loading: true } };
