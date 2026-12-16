import type { Meta, StoryObj } from '@storybook/react-vite';
import { codeExample, placeholderIcon, stateTable, statesParameters } from '../storyKit';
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
  // Zakładka Design: podgląd z Figmy, widoczny po zalogowaniu do Figmy z dostępem do pliku.
  parameters: { design: { type: 'figma', url: 'https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-31170' } },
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
  parameters: codeExample(...variants.map((variant) => `<Badge variant="${variant}">Label</Badge>`)),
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
  parameters: {
    ...statesParameters,
    ...codeExample('// Focus działa sam, gdy odznaka ma tabIndex.', '<Badge tabIndex={0}>Label</Badge>'),
  },
  render: (args) =>
    stateTable({
      rows: variants,
      states: [{ name: 'Default' }, { name: 'Focus', pseudo: 'focus' }],
      render: (variant) => <Badge {...args} variant={variant} tabIndex={0} />,
    }),
};

export const WithIcon: Story = {
  parameters: codeExample('<Badge leftIcon={<Icon />}>Label</Badge>', '<Badge rightIcon={<Icon />}>Label</Badge>'),
  render: (args) => (
    <div className="flex flex-wrap gap-md">
      <Badge {...args} leftIcon={placeholderIcon}>
        Left icon
      </Badge>
      <Badge {...args} rightIcon={placeholderIcon}>
        Right icon
      </Badge>
    </div>
  ),
};

export const Loading: Story = { args: { loading: true } };
