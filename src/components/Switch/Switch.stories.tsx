import type { Meta, StoryObj } from '@storybook/react-vite';
import { StateTable, statesParameters } from '../StateTable';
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

export const UncheckedFocus: Story = { parameters: { pseudo: { focusVisible: true } } };
export const CheckedFocus: Story = { args: { defaultChecked: true }, parameters: { pseudo: { focusVisible: true } } };

export const SmallUnchecked: Story = { args: { size: 'sm' } };
export const SmallChecked: Story = { args: { size: 'sm', defaultChecked: true } };
export const SmallUncheckedDisabled: Story = { args: { size: 'sm', disabled: true } };
export const SmallCheckedDisabled: Story = { args: { size: 'sm', defaultChecked: true, disabled: true } };
export const SmallUncheckedFocus: Story = { args: { size: 'sm' }, parameters: { pseudo: { focusVisible: true } } };
export const SmallCheckedFocus: Story = {
  args: { size: 'sm', defaultChecked: true },
  parameters: { pseudo: { focusVisible: true } },
};

/** Wszystkie stany obok siebie. */
export const States: Story = {
  parameters: statesParameters,
  render: (args) => (
    <StateTable
      rows={['md', 'sm']}
      states={[
        { name: 'Unchecked' },
        { name: 'Checked', props: { defaultChecked: true } },
        { name: 'Unchecked + Focus', pseudo: 'focus' },
        { name: 'Checked + Focus', pseudo: 'focus', props: { defaultChecked: true } },
        { name: 'Unchecked + Disabled', props: { disabled: true } },
        { name: 'Checked + Disabled', props: { defaultChecked: true, disabled: true } },
      ]}
    >
      {(size, props) => <Switch {...args} {...props} size={size} />}
    </StateTable>
  ),
};
