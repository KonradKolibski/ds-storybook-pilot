import type { Meta, StoryObj } from '@storybook/react-vite';
import { codeExample, stateTable, statesParameters } from '../storyKit';
import { RadioGroup } from './RadioGroup';

const values = ['unchecked', 'checked'] as const;

/**
 * Opcja z etykietą. Kilka opcji z tym samym `name` to grupa, w której można wybrać tylko jedną.
 *
 * [Komponent w Figmie](https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-15164)
 */
const meta = {
  title: 'Components/RadioGroup',
  component: RadioGroup,
  // Zakładka Design: podgląd z Figmy, widoczny po zalogowaniu do Figmy z dostępem do pliku.
  parameters: {
    design: { type: 'figma', url: 'https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-15164' },
  },
  args: {
    label: 'Label',
    name: 'radio-group-default',
    layout: 'inline',
    weight: 'medium',
    disabled: false,
  },
  argTypes: {
    layout: { control: 'inline-radio', options: ['inline', 'block'] },
    weight: { control: 'inline-radio', options: ['medium', 'normal'] },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Zmieniaj układ, grubość i stan w panelu Controls. */
export const Default: Story = {};

/** Typowe użycie: kilka opcji w <fieldset> z tym samym `name`. */
export const Group: Story = {
  parameters: codeExample(
    '<fieldset>',
    '  <legend>Dostawa</legend>',
    '  <RadioGroup name="dostawa" value="kurier" label="Kurier" defaultChecked />',
    '  <RadioGroup name="dostawa" value="paczkomat" label="Paczkomat" />',
    '  <RadioGroup name="dostawa" value="odbior" label="Odbiór osobisty" disabled />',
    '</fieldset>',
  ),
  render: (args) => (
    <fieldset className="flex flex-col gap-xs">
      <legend className="pb-xs font-body text-small leading-small font-medium text-foreground">Dostawa</legend>
      <RadioGroup {...args} name="dostawa" value="kurier" label="Kurier" defaultChecked />
      <RadioGroup {...args} name="dostawa" value="paczkomat" label="Paczkomat" />
      <RadioGroup {...args} name="dostawa" value="odbior" label="Odbiór osobisty" disabled />
    </fieldset>
  ),
};

/** Inline: szerokość według tekstu. Block: cała szerokość rodzica (tu 240 px, jak w Figmie). */
export const Layouts: Story = {
  parameters: codeExample(
    '<RadioGroup label="Label" layout="inline" />',
    '<RadioGroup label="Label" layout="block" />',
  ),
  render: (args) => (
    <div className="flex w-60 flex-col gap-xs">
      <RadioGroup {...args} name="layout" layout="inline" />
      <RadioGroup {...args} name="layout" layout="block" />
    </div>
  ),
};

export const Weights: Story = {
  parameters: codeExample(
    '<RadioGroup label="Label" weight="medium" />',
    '<RadioGroup label="Label" weight="normal" />',
  ),
  render: (args) => {
    // Każda komórka ma własny `name`, żeby zaznaczenia sobie nie przeszkadzały.
    let cell = 0;
    return stateTable({
      rows: values,
      states: [
        { name: 'medium', props: { weight: 'medium' as const } },
        { name: 'normal', props: { weight: 'normal' as const } },
      ],
      render: (value, props) => (
        <RadioGroup {...args} {...props} name={`cell-${cell++}`} defaultChecked={value === 'checked'} />
      ),
    });
  },
};

/** Focus jest tu włączony na stałe. */
export const States: Story = {
  parameters: {
    ...statesParameters,
    ...codeExample(
      '// Focus działa sam, bez propsów.',
      '<RadioGroup name="dostawa" label="Kurier" defaultChecked />',
      '<RadioGroup name="dostawa" label="Paczkomat" aria-invalid />',
      '<RadioGroup name="dostawa" label="Odbiór osobisty" disabled />',
    ),
  },
  render: (args) => {
    // Każda komórka ma własny `name`, żeby zaznaczenia sobie nie przeszkadzały.
    let cell = 0;
    return stateTable({
      rows: values,
      states: [
        { name: 'Default' },
        { name: 'Focus', pseudo: 'focus' },
        { name: 'Error', props: { 'aria-invalid': true } },
        { name: 'Disabled', props: { disabled: true } },
      ],
      render: (value, props) => (
        <RadioGroup {...args} {...props} name={`cell-${cell++}`} defaultChecked={value === 'checked'} />
      ),
    });
  },
};
