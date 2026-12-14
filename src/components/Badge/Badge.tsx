import type { HTMLAttributes, ReactNode } from 'react';
import { Spinner } from '../Spinner/Spinner';

// Figma: „Badge” (1953:31170). Stan Focus działa, gdy odznaka dostanie `tabIndex`.
export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'success' | 'warning' | 'info';
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  /** Figma: „Show spinner”. */
  loading?: boolean;
};

const base =
  'inline-flex items-center justify-center gap-2xs rounded-full px-xs py-3xs font-body text-mini leading-mini font-semibold whitespace-nowrap ' +
  'outline-hidden focus-visible:ring-2 focus-visible:ring-ring';

// Tło wariantów statusu w Figmie to dwie warstwy: kolor statusu i alpha-85 na wierzchu.
const tint = 'bg-linear-to-r from-alpha-white-switch-alpha-85 to-alpha-white-switch-alpha-85';

const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
  primary: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
  outline: 'bg-card text-foreground inset-ring-1 inset-ring-border focus-visible:bg-transparent',
  ghost: 'bg-card text-foreground focus-visible:bg-transparent',
  destructive: `bg-destructive text-destructive-foreground ${tint}`,
  success: `bg-success text-success-foreground ${tint}`,
  warning: `bg-warning text-warning-foreground ${tint}`,
  info: `bg-info text-info-foreground ${tint}`,
};

const icon = 'inline-flex size-sm shrink-0 *:size-full';

export function Badge({
  variant = 'primary',
  leftIcon,
  rightIcon,
  loading = false,
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span className={[base, variants[variant], className].filter(Boolean).join(' ')} {...rest}>
      {loading && <Spinner className="size-sm shrink-0" />}
      {leftIcon && <span className={icon}>{leftIcon}</span>}
      {children}
      {rightIcon && <span className={icon}>{rightIcon}</span>}
    </span>
  );
}
