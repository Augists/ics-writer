import * as React from 'react'
import { cn } from '../../lib/utils'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'btn inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold transition-all',
          'disabled:opacity-55 disabled:pointer-events-none',
          className,
        )}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'
