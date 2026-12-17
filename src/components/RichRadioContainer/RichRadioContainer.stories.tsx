import type { Meta, StoryObj } from '@storybook/react-vite';
import { codeExample, stateTable, statesParameters } from '../storyKit';
import { RichRadioContainer } from './RichRadioContainer';

const values = ['unchecked', 'checked'] as const;

/**
 * Opcja jako karta: tytuł, opcjonalny opis i miejsce na dodatkową treść. Kilka kart z tym samym `name` to grupa.
 *
 * [Komponent w Figmie](https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=2256-19124)
 */
const meta = {
  title: 'Components/RichRadioContainer',
  component: RichRadioContainer,
  // Zakładka Design: podgląd z Figmy, widoczny po zalogowaniu do Figmy z dostępem do pliku.
  parameters: {
    design: { type: 'figma', url: 'https://www.figma.com/design/OvCZ51fp0RWjgvHEVQtW59/?node-id=2256-19124' },
  },
  args: { label: 'Line 1', name: 'rich-radio-default', flipped: false, disabled: false },
  decorators: [(Story) => <div className="w-60">{Story()}</div>],
} satisfies Meta<typeof RichRadioContainer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Zmieniaj tekst, stronę kółka i stan w panelu Controls. */
export const Default: Story = {};

/** Figma: „Show Line 2”. */
export const WithDescription: Story = { args: { description: 'Line 2' } };

/** Figma: Flipped=True. */
export const Flipped: Story = { args: { flipped: true, description: 'Line 2' } };

/** Typowe użycie: kilka kart z tym samym `name`. */
export const Group: Story = {
  parameters: codeExample(
    '<fieldset className="flex flex-col gap-xs">',
    '  <legend>Plan</legend>',
    '  <RichRadioContainer name="plan" value="start" label="Start" description="Do 3 projektów" defaultChecked />',
    '  <RichRadioContainer name="plan" value="pro" label="Pro" description="Bez limitu projektów" />',
    '</fieldset>',
  ),
  render: (args) => (
    <fieldset className="flex flex-col gap-xs">
      <legend className="pb-xs font-body text-small leading-small font-medium text-foreground">Plan</legend>
      <RichRadioContainer
        {...args}
        name="plan"
        value="start"
        label="Start"
        description="Do 3 projektów"
        defaultChecked
      />
      <RichRadioContainer {...args} name="plan" value="pro" label="Pro" description="Bez limitu projektów" />
    </fieldset>
  ),
};

/** Hover jest tu włączony na stałe. */
export const States: Story = {
  parameters: {
    ...statesParameters,
    ...codeExample(
      '// Hover i Focus działają same, bez propsów.',
      '<RichRadioContainer name="plan" label="Start" defaultChecked />',
      '<RichRadioContainer name="plan" label="Pro" aria-invalid />',
      '<RichRadioContainer name="plan" label="Pro" flipped />',
      '<RichRadioContainer name="plan" label="Enterprise" disabled />',
    ),
  },
  render: (args) => {
    // Każda komórka ma własny `name`, żeby zaznaczenia sobie nie przeszkadzały.
    let cell = 0;
    return stateTable({
      rows: values,
      states: [
        { name: 'Default' },
        { name: 'Hover', pseudo: 'hover' },
        { name: 'Focus', pseudo: 'focus' },
        { name: 'Error', props: { 'aria-invalid': true } },
        { name: 'Flipped', props: { flipped: true } },
        { name: 'Disabled', props: { disabled: true } },
      ],
      render: (value, props) => (
        <div className="w-60">
          <RichRadioContainer
            {...args}
            {...props}
            name={`cell-${cell++}`}
            defaultChecked={value === 'checked'}
          />
        </div>
      ),
    });
  },
};
