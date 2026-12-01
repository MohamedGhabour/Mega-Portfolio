import * as React from 'react'
import { cn } from '@/lib/utils'

interface SeparatorProps extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: 'horizontal' | 'vertical'
}

function Separator({ className, orientation = 'horizontal', ...props }: SeparatorProps) {
  return (
    <hr
      role="separator"
      aria-orientation={orientation}
      className={cn(
        'border-[var(--color-border)]',
        orientation === 'horizontal' ? 'w-full border-t' : 'h-full border-s',
        className
      )}
      {...props}
    />
  )
}

export { Separator }
