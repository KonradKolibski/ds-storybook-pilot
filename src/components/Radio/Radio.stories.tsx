import type { Meta, StoryObj } from '@storybook/react-vite';
import { codeExample, stateTable, statesParameters } from '../storyKit';
import { Radio } from './Radio';

const values = ['unchecked', 'checked'] as const;

/**
 * Wybór jednej opcji z kilku. Opcje z tym samym `name` tworzą grupę: zaznaczenie jednej odznacza pozostałe.
 * Z etykietą użyj `RadioGroup`, jako karty `RichRadioContainer`.
 *
 * [Komponent w Figmie](https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-15087)
 */
const meta = {
  title: 'Components/Radio',
  component: Radio,
  // Zakładka Design: podgląd z Figmy, widoczny po zalogowaniu do Figmy z dostępem do pliku.
  parameters: {
    design: { type: 'figma', url: 'https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=1953-15087' },
  },
  args: {
    'aria-label': 'Dostawa kurierem',
    name: 'radio-default',
    disabled: false,
  },
} satisfies Meta<typeof Radio>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Zmieniaj stan w panelu Controls. */
export const Default: Story = {};

export const Checked: Story = { args: { defaultChecked: true } };

/** Focus jest tu włączony na stałe. */
export const Focus: Story = {
  args: { defaultChecked: true },
  parameters: { pseudo: { focusVisible: true } },
};

export const Error: Story = { args: { 'aria-invalid': true } };

export const Disabled: Story = { args: { disabled: true } };

/** Focus jest tu włączony na stałe. */
export const States: Story = {
  parameters: {
    ...statesParameters,
    ...codeExample(
      '// Focus działa sam, bez propsów.',
      '<Radio name="dostawa" value="kurier" defaultChecked aria-label="Kurier" />',
      '<Radio name="dostawa" value="paczkomat" aria-invalid aria-label="Paczkomat" />',
      '<Radio name="dostawa" value="odbior" disabled aria-label="Odbiór osobisty" />',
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
        {
          name: 'Error Focus',
          pseudo: 'focus',
          props: { 'aria-invalid': true },
        },
        { name: 'Disabled', props: { disabled: true } },
      ],
      render: (value, props) => (
        <Radio {...args} {...props} name={`cell-${cell++}`} defaultChecked={value === 'checked'} />
      ),
    });
  },
};
