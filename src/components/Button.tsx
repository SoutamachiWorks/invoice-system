import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'pagaro-brand-gradient text-white font-semibold hover:brightness-110 active:brightness-95 disabled:opacity-50 border border-red-500/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
  secondary:
    'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium border border-[var(--border-default)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] active:brightness-95 disabled:opacity-50',
  ghost:
    'bg-transparent text-[var(--text-secondary)] font-medium hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] active:brightness-95 disabled:opacity-50',
  danger:
    'bg-red-700 text-white font-semibold hover:bg-red-800 active:bg-red-900 disabled:opacity-50 border border-red-600/60',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-3.5 text-sm rounded-[10px] gap-1.5',
  md: 'min-h-11 px-4 text-sm rounded-[10px] gap-2',
  lg: 'min-h-12 px-5 text-base rounded-[10px] gap-2',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center transition-all duration-150 active:scale-[0.98] select-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
