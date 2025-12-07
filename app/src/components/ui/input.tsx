import * as React from 'react'
import { cn } from '../../lib/utils'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          'frost-input h-10 w-full px-3 py-2 text-sm',
          className,
        )}
        {...props}
      />
    )
  },
)
Input.displayName = 'Input'
