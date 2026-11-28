import * as React from 'react'
import { Button as UIButton, ButtonProps as UIButtonProps } from '@/shared/ui'
import { clsx } from 'clsx'

export interface ButtonProps extends Omit<UIButtonProps, 'variant'> {
  variant?: 'default' | 'primary' | 'destructive' | 'danger' | 'outline' | 'secondary' | 'ghost'
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant, className, children, ...props }, ref) => {
    let resolvedVariant = variant
    if (!resolvedVariant) {
      if (className && typeof className === 'string' && className.includes('bg-primary')) {
        resolvedVariant = 'primary'
      } else {
        resolvedVariant = 'secondary'
      }
    }

    let uiVariant: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' = 'secondary'
    if (resolvedVariant === 'primary' || resolvedVariant === 'default') {
      uiVariant = 'primary'
    } else if (resolvedVariant === 'destructive' || resolvedVariant === 'danger') {
      uiVariant = 'danger'
    } else if (resolvedVariant === 'outline') {
      uiVariant = 'outline'
    } else if (resolvedVariant === 'ghost') {
      uiVariant = 'ghost'
    } else {
      uiVariant = 'secondary'
    }

    return (
      <UIButton
        ref={ref}
        variant={uiVariant}
        className={clsx(className)}
        {...props}
      >
        {children}
      </UIButton>
    )
  }
)

Button.displayName = 'Button'
export default Button
