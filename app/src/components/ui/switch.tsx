import * as React from 'react'
import * as SwitchPrimitives from '@radix-ui/react-switch'
import { cn } from '../../lib/utils'

export interface SwitchProps extends React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root> {}

export const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  SwitchProps
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root ref={ref} className={cn('SwitchRoot', className)} {...props}>
    <SwitchPrimitives.Thumb className="SwitchThumb" />
  </SwitchPrimitives.Root>
))
Switch.displayName = 'Switch'

