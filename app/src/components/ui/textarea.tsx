import * as React from 'react'
import { cn } from '../../lib/utils'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'frost-input min-h-[96px] w-full px-3 py-2 text-sm',
          className,
        )}
        {...props}
      />
    )
  },
)
Textarea.displayName = 'Textarea'
