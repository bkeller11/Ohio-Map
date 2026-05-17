import clsx from 'clsx';
import type { HTMLAttributes, ReactNode } from 'react';

export function GlassCard({
  children,
  className,
  deep = false,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode; deep?: boolean }) {
  return (
    <div
      {...rest}
      className={clsx(
        deep ? 'glass-deep' : 'glass',
        'rounded-2xl text-ink',
        className,
      )}
    >
      {children}
    </div>
  );
}
