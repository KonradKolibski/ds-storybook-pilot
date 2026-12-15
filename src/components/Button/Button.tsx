import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from '../Spinner/Spinner';

// Figma: „Button - Nova” (1953:29720).
// Stany z Figmy: Hover & Active, Focus i Disabled to stany przeglądarki, Invalid to `aria-invalid`.
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link';
  /** Figma: Extra small = xs, Small = sm, Default = md, Large = lg. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  /** Figma: „Show spinner”. Pokazuje spinner przed treścią i ustawia `aria-busy`. */
  loading?: boolean;
};

// Obrysy to cienie (ring / inset-ring), nie border: w Figmie nie zmieniają wymiarów przycisku.
// Pseudoelement `after` to „Hit area” z Figmy: cel dotyku 48 px niezależnie od rozmiaru.
// `m-0 border-0` i `bg-transparent`: paczka nie zawiera preflightu, więc kasujemy natywny wygląd <button>.
const base =
  'relative m-0 inline-flex cursor-pointer items-center justify-center border-0 font-body font-medium whitespace-nowrap outline-hidden ' +
  'after:absolute after:top-1/2 after:left-1/2 after:h-5xl after:w-full after:min-w-5xl after:-translate-1/2 ' +
  'focus-visible:ring-2 focus-visible:ring-ring aria-invalid:focus-visible:ring-2 aria-invalid:focus-visible:ring-ring-error ' +
  'disabled:pointer-events-none disabled:opacity-50';

const invalidOutside = 'aria-invalid:ring-1 aria-invalid:ring-destructive';

const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: `bg-primary text-primary-foreground hover:opacity-90 active:opacity-90 ${invalidOutside}`,
  secondary: `bg-secondary text-secondary-foreground hover:opacity-80 active:opacity-80 ${invalidOutside}`,
  outline:
    'bg-alpha-white-outline-bg text-foreground inset-ring-1 inset-ring-input ' +
    'hover:bg-alpha-white-switch-alpha-30 hover:bg-linear-to-r hover:from-alpha-black-switch-alpha-5 hover:to-alpha-black-switch-alpha-5 hover:shadow-xs ' +
    'active:bg-alpha-white-switch-alpha-30 active:bg-linear-to-r active:from-alpha-black-switch-alpha-5 active:to-alpha-black-switch-alpha-5 active:shadow-xs ' +
    'focus-visible:bg-alpha-white-switch-alpha-100 aria-invalid:bg-alpha-white-switch-alpha-100 ' +
    'aria-invalid:inset-ring-destructive aria-invalid:focus-visible:inset-ring-0',
  ghost:
    'bg-transparent text-foreground hover:bg-alpha-black-switch-alpha-5 active:bg-alpha-black-switch-alpha-5 ' +
    'aria-invalid:inset-ring-1 aria-invalid:inset-ring-destructive aria-invalid:focus-visible:inset-ring-0',
  // Tło Destructive w Figmie to dwie warstwy: kolor destructive i alpha-85 na wierzchu.
  destructive:
    'bg-destructive bg-linear-to-r from-alpha-white-switch-alpha-85 to-alpha-white-switch-alpha-85 text-destructive-foreground ' +
    `hover:opacity-90 active:opacity-90 ${invalidOutside}`,
  link: `bg-transparent text-foreground hover:underline active:underline focus-visible:underline aria-invalid:underline ${invalidOutside}`,
};

const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
  xs: 'gap-out-of-scale-1-5 rounded-md px-sm py-xs text-mini leading-mini',
  sm: 'gap-out-of-scale-1-5 rounded-md px-sm py-xs text-small leading-small',
  md: 'min-h-4xl gap-out-of-scale-1-5 rounded-lg px-md py-out-of-scale-2-5 text-small leading-small',
  lg: 'min-h-5xl gap-xs rounded-xl px-md py-sm text-regular leading-regular',
};

const iconSizes: Record<NonNullable<ButtonProps['size']>, string> = {
  xs: 'size-md',
  sm: 'size-md',
  md: 'size-md',
  lg: 'size-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  loading = false,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const icon = `inline-flex shrink-0 *:size-full ${iconSizes[size]}`;
  return (
    <button
      type={type}
      aria-busy={loading || undefined}
      className={[base, variants[variant], sizes[size], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {loading && <Spinner className={`shrink-0 ${iconSizes[size]}`} />}
      {leftIcon && <span className={icon}>{leftIcon}</span>}
      {children}
      {rightIcon && <span className={icon}>{rightIcon}</span>}
    </button>
  );
}
