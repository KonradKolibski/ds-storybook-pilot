import type { ReactNode } from 'react';
import { Radio, type RadioProps } from '../Radio/Radio';

// Figma: „Rich Radio Container - Nova” (2256:19124). Karta z kółkiem Radio, tytułem i opcjonalnym opisem.
// Hover to stan przeglądarki, Checked to zaznaczony input, Error to `aria-invalid`.
export type RichRadioContainerProps = RadioProps & {
  /** Figma: „Line 1”. */
  label: ReactNode;
  /** Figma: „Line 2” (domyślnie ukryta). */
  description?: ReactNode;
  /** Figma: „Slot” pod tekstem, np. dodatkowe pola po wybraniu opcji. */
  children?: ReactNode;
  /** Figma: Flipped=True, kółko po prawej. */
  flipped?: boolean;
};

const card =
  'relative flex w-full cursor-pointer items-start gap-sm rounded-lg bg-card p-sm inset-ring-1 inset-ring-border ' +
  'font-body text-small leading-small font-medium text-foreground ' +
  // Checked: tło „primary” z 95% bieli i obrys „primary” z 70% bieli, jak dwie warstwy w Figmie.
  'has-checked:bg-primary has-checked:bg-linear-to-r has-checked:from-alpha-white-switch-alpha-95 has-checked:to-alpha-white-switch-alpha-95 has-checked:inset-ring-primary ' +
  'before:pointer-events-none before:absolute before:inset-0 before:rounded-lg ' +
  'has-checked:before:inset-ring-1 has-checked:before:inset-ring-alpha-white-switch-alpha-70 ' +
  'has-aria-invalid:inset-ring-destructive has-aria-invalid:before:hidden ' +
  // Hover: 3% czerni na wierzchu.
  'after:pointer-events-none after:absolute after:inset-0 after:rounded-lg hover:after:bg-alpha-black-switch-alpha-333';

export function RichRadioContainer({
  label,
  description,
  children,
  flipped = false,
  className,
  ...rest
}: RichRadioContainerProps) {
  return (
    <label className={[card, flipped ? 'flex-row-reverse' : '', className].filter(Boolean).join(' ')}>
      {/* „Aligner” z Figmy: kółko 2 px niżej, na środku pierwszej linii tekstu. */}
      <span className="flex pt-3xs">
        {/* Błąd pokazuje czerwona ramka karty, kółko zostaje szare (decyzja designera z 17.12.2026). */}
        <Radio {...rest} showInvalid={false} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-out-of-scale-1-5">
        <span>{label}</span>
        {description && (
          <span className="text-mini leading-mini font-regular text-muted-foreground">{description}</span>
        )}
        {children}
      </span>
    </label>
  );
}
