import * as React from 'react'
import { Input, type InputProps } from '@/components/ui/input'
import { formatPhone, tryNormalizePhone } from '@/lib/phone'

/**
 * Telefon input'u — blur'da normalize edip formatlı olarak gösterir.
 * `value` prop'unu olduğu gibi tutar, sadece onChange'i bypass etmez.
 */
export const PhoneInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ onBlur, ...props }, ref) => {
    const handleBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
      const normalized = tryNormalizePhone(e.currentTarget.value)
      if (normalized) {
        const formatted = formatPhone(normalized)
        if (formatted !== e.currentTarget.value) {
          e.currentTarget.value = formatted
          e.currentTarget.dispatchEvent(new Event('input', { bubbles: true }))
        }
      }
      onBlur?.(e)
    }

    return <Input ref={ref} type="tel" inputMode="tel" {...props} onBlur={handleBlur} />
  },
)
PhoneInput.displayName = 'PhoneInput'
