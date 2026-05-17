import clsx from 'clsx';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'ghost' | 'solid';
  size?: 'sm' | 'md';
}

export function IconButton({
  children,
  className,
  variant = 'ghost',
  size = 'md',
  ...rest
}: Props) {
  return (
    <button
      type="button"
      {...rest}
      className={clsx(
        'inline-flex items-center justify-center rounded-xl transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-accent-500/60',
        size === 'sm' ? 'h-7 w-7' : 'h-9 w-9',
        variant === 'ghost'
          ? 'text-ink-muted hover:bg-surface-border/60 hover:text-ink'
          : 'bg-accent-500 text-white shadow hover:bg-accent-600',
        className,
      )}
    >
      {children}
    </button>
  );
}
