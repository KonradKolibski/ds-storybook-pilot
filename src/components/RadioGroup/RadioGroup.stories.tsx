import type { Meta, StoryObj } from '@storybook/react-vite';
import { codeExample, stateTable, statesParameters } from '../storyKit';
import { RadioGroup } from './RadioGroup';

const values = ['unchecked', 'checked'] as const;
const layouts = ['inline', 'block'] as const;
const weights = ['medium', 'normal'] as const;

/**
 * Opcja z etykietą. Kilka opcji z tym samym `name` to grupa, w której można wybrać tylko jedną.
 *
 * ```tsx
 * <fieldset>
 *   <legend>Dostawa</legend>
 *   <RadioGroup name="dostawa" value="kurier" label="Kurier" defaultChecked />
 *   <RadioGroup name="dostawa" value="paczkomat" label="Paczkomat" />
 * </fieldset>
 * ```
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
    layout: { control: 'inline-radio', options: layouts },
    weight: { control: 'inline-radio', options: weights },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Zmieniaj układ, grubość i stan w panelu Controls. */
export const Default: Story = {};

/** Figma: Layout (wiersze) × Weight (kolumny). Block zajmuje całą szerokość rodzica, tu 240 px jak w Figmie. */
export const Variants: Story = {
  parameters: codeExample(
    '<RadioGroup label="Label" layout="inline" weight="medium" />',
    '<RadioGroup label="Label" layout="block" weight="normal" />',
  ),
  render: (args) => {
    let cell = 0;
    return stateTable({
      rows: layouts,
      states: weights.map((weight) => ({ name: weight, props: { weight } })),
      render: (layout, props) => (
        <div className="w-60">
          <RadioGroup {...args} {...props} layout={layout} name={`variant-${cell++}`} />
        </div>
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
