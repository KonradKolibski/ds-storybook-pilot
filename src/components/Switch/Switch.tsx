import type { InputHTMLAttributes } from 'react';

// Figma: „Switch - Nova” (1953:13000).
// Natywny checkbox z role="switch": działa z klawiaturą, formularzem, `checked` i `defaultChecked`.
// Nazwę dla czytników ekranu podaje `<label htmlFor>` albo `aria-label`.
export type SwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'size'> & {
  /** Figma: Small = sm, Default = md, Large = lg. */
  size?: 'sm' | 'md' | 'lg';
};

const tracks: Record<NonNullable<SwitchProps['size']>, string> = {
  sm: 'w-xl peer-checked:*:translate-x-out-of-scale-2-5',
  md: 'w-2xl peer-checked:*:translate-x-out-of-scale-3-5',
  // 18 px z Figmy nie ma tokenu. To dokładnie 90% szerokości kółka.
  lg: 'w-4xl peer-checked:*:translate-x-9/10',
};

const thumbs: Record<NonNullable<SwitchProps['size']>, string> = {
  sm: 'size-sm',
  md: 'size-md',
  lg: 'size-lg',
};

export function Switch({ size = 'md', className, ...rest }: SwitchProps) {
  return (
    <span className={['relative inline-flex shrink-0 align-middle', className].filter(Boolean).join(' ')}>
      {/* Niewidoczny input jest jednocześnie „Hit area” z Figmy: cel dotyku 48 px. */}
      <input
        type="checkbox"
        role="switch"
        className="peer absolute top-1/2 left-1/2 m-0 size-5xl -translate-1/2 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        {...rest}
      />
      <span
        aria-hidden="true"
        className={
          'pointer-events-none box-border flex rounded-full p-px transition-colors ' +
          'bg-muted bg-linear-to-r from-alpha-black-switch-alpha-20 to-alpha-black-switch-alpha-20 ' +
          'peer-checked:peer-enabled:bg-primary peer-checked:peer-enabled:bg-none ' +
          'peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:opacity-30 ' +
          tracks[size]
        }
      >
        <span className={`rounded-full bg-primary-foreground transition-transform ${thumbs[size]}`} />
      </span>
    </span>
  );
}
