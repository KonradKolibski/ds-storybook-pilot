import type { ReactNode } from 'react';
import { Radio, type RadioProps } from '../Radio/Radio';

// Figma: „Radio Group - Nova” (1953:15164). W Figmie to jedna opcja: kółko Radio z etykietą.
// Grupę składa się z kilku RadioGroup z tym samym `name`, najlepiej w <fieldset> z <legend>.
export type RadioGroupProps = RadioProps & {
  /** Tekst opcji. */
  label: ReactNode;
  /** Figma: Layout=Inline (szerokość według tekstu) albo Block (cała szerokość rodzica). */
  layout?: 'inline' | 'block';
  /** Figma: Weight=Medium albo Normal. */
  weight?: 'medium' | 'normal';
};

const layouts: Record<NonNullable<RadioGroupProps['layout']>, string> = {
  inline: 'inline-flex',
  block: 'flex w-full',
};

const weights: Record<NonNullable<RadioGroupProps['weight']>, string> = {
  medium: 'font-medium',
  normal: 'font-regular',
};

export function RadioGroup({ label, layout = 'inline', weight = 'medium', className, ...rest }: RadioGroupProps) {
  return (
    <label
      className={[
        'group min-h-xl cursor-pointer items-center gap-xs font-body text-small leading-small text-foreground has-disabled:cursor-not-allowed',
        layouts[layout],
        weights[weight],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Radio {...rest} />
      {/* Kółko ma własne przyciemnienie przy Disabled, więc 50% dostaje tylko tekst. */}
      <span className="group-has-disabled:opacity-50">{label}</span>
    </label>
  );
}
