import type { Meta, StoryObj } from '@storybook/react-vite';
import { Switch } from './Switch';

const meta = {
  title: 'Components/Switch',
  component: Switch,
  args: { 'aria-label': 'Ukryj niedostępne' },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
  parameters: {
    design: { type: 'figma', url: 'https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-13000' },
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unchecked: Story = {};
export const Checked: Story = { args: { defaultChecked: true } };
export const UncheckedDisabled: Story = { args: { disabled: true } };
export const CheckedDisabled: Story = { args: { defaultChecked: true, disabled: true } };

export const SmallUnchecked: Story = { args: { size: 'sm' } };
export const SmallChecked: Story = { args: { size: 'sm', defaultChecked: true } };
export const SmallUncheckedDisabled: Story = { args: { size: 'sm', disabled: true } };
export const SmallCheckedDisabled: Story = { args: { size: 'sm', defaultChecked: true, disabled: true } };

/** Zestawienie do porównania z Figmą. Tab pokazuje stan Focus. */
export const Matrix: Story = {
  render: (args) => (
    <div className="inline-grid grid-cols-4 gap-5xl">
      {(['md', 'sm'] as const).flatMap((size) =>
        [{}, { defaultChecked: true }, { disabled: true }, { defaultChecked: true, disabled: true }].map((state, i) => (
          <Switch key={`${size}-${i}`} {...args} {...state} size={size} />
        )),
      )}
    </div>
  ),
};
