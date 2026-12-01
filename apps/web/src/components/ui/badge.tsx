import * as React from 'react'
import { cn } from '@/lib/utils'

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'outline' | 'accent'
}

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default:
      'bg-[var(--color-muted)] text-[var(--color-muted-foreground)] border border-[var(--color-border)]',
    primary:
      'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]',
    secondary:
      'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] border border-[var(--color-border)]',
    outline:
      'border border-[var(--color-border)] text-[var(--color-foreground)] bg-transparent',
    accent:
      'bg-[var(--color-accent)] text-[var(--color-accent-foreground)]',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
        variants[variant],
        className
      )}
      {...props}
    />
  )
}

export { Badge }
