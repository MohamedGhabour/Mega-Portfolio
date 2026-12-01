import { cn } from '@/lib/utils'

interface SkipLinkProps {
  label: string
}

export function SkipLink({ label }: SkipLinkProps) {
  return (
    <a
      href="#main-content"
      className={cn(
        'fixed start-4 top-4 z-[9999] rounded-lg px-4 py-2 text-sm font-medium',
        'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]',
        'translate-y-[-200%] transition-transform',
        'focus:translate-y-0'
      )}
    >
      {label}
    </a>
  )
}
