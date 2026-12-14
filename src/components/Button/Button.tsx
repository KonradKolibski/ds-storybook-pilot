import type { ButtonHTMLAttributes } from 'react';

// Szkic do pilota. Zostanie dopasowany do komponentu Button z pliku Figmy
// „DS Storybook - test flow”, gdy Claude dostanie dostęp do tego pliku (Etap 3).
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md';
};

const base =
  'inline-flex items-center justify-center gap-xs rounded-md font-semibold transition-colors ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-default ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-primary-default text-text-on-primary hover:bg-primary-hover',
  secondary: 'border border-border-default bg-bg-default text-text-default hover:bg-bg-subtle',
  danger: 'bg-danger-default text-text-on-primary',
};

const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'px-md py-xs text-sm',
  md: 'px-lg py-sm text-md',
};

export function Button({ variant = 'primary', size = 'md', className, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={[base, variants[variant], sizes[size], className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
}
