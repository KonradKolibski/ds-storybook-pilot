import type { InputHTMLAttributes } from 'react';

// Figma: „Radio - Nova” (1953:15087).
// Natywny input type="radio": działa z klawiaturą (strzałki w grupie o tym samym `name`), formularzem,
// `checked` i `defaultChecked`. Stany z Figmy: Focus i Disabled to stany przeglądarki, Error to `aria-invalid`.
// Nazwę dla czytników ekranu podaje `<label>` albo `aria-label`.
export type RadioProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'>;

// Obrysy to cienie (inset-ring / ring): w Figmie obrys jest w środku kółka i nie zmienia jego wymiarów.
const circle =
  'pointer-events-none relative flex size-md items-center justify-center rounded-full inset-ring-1 inset-ring-input transition-colors ' +
  'peer-checked:bg-primary peer-checked:inset-ring-primary ' +
  'peer-aria-invalid:inset-ring-destructive peer-checked:peer-aria-invalid:peer-focus-visible:inset-ring-primary ' +
  'peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-aria-invalid:peer-focus-visible:ring-ring-error ' +
  // Focus bez zaznaczenia: obrys „input” przyciemniony o 20% czerni, jak w Figmie.
  'before:absolute before:inset-0 before:rounded-full ' +
  'peer-focus-visible:before:inset-ring-1 peer-focus-visible:before:inset-ring-alpha-black-switch-alpha-20 ' +
  'peer-checked:before:hidden peer-aria-invalid:before:hidden ' +
  'peer-disabled:opacity-50 peer-checked:peer-disabled:opacity-30 ' +
  'peer-checked:*:block';

export function Radio({ className, ...rest }: RadioProps) {
  return (
    <span className={['relative inline-flex shrink-0 align-middle', className].filter(Boolean).join(' ')}>
      {/* Niewidoczny input jest jednocześnie „Hit area” z Figmy: cel dotyku 48 px. */}
      <input
        type="radio"
        className="peer absolute top-1/2 left-1/2 m-0 size-5xl -translate-1/2 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        {...rest}
      />
      <span aria-hidden="true" className={circle}>
        <span className="hidden size-xs rounded-full bg-alpha-white-switch-alpha-100" />
      </span>
    </span>
  );
}
