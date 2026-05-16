import { useEffect, useRef, useState } from 'react'
import { Check, Pipette } from 'lucide-react'
import { BADGE_PALETTE, PALETTE_KEYS } from '@/domain/appearance'
import {
  isHex,
  isPaletteKey,
  paletteDotStyle,
  paletteStyle,
} from '@/lib/badgeColors'
import { cn } from '@/lib/cn'

interface PaletteSwatchPickerProps {
  /** Görüntüde gösterilecek örnek etiket — seçili rengin canlı önizlemesi. */
  label: string
  value: string
  onChange: (next: string) => void
  disabled?: boolean
}

const DEFAULT_CUSTOM_HEX = '#7c3aed'

export function PaletteSwatchPicker({
  label,
  value,
  onChange,
  disabled,
}: PaletteSwatchPickerProps) {
  const colorInputRef = useRef<HTMLInputElement>(null)
  const [draftHex, setDraftHex] = useState<string>(isHex(value) ? value : DEFAULT_CUSTOM_HEX)

  useEffect(() => {
    if (isHex(value)) setDraftHex(value)
  }, [value])

  const isCustom = isHex(value)
  const swatchLabel = isCustom
    ? value.toLowerCase()
    : isPaletteKey(value)
      ? BADGE_PALETTE[value].label
      : 'Antrasit'

  const openColorPicker = () => {
    if (disabled) return
    colorInputRef.current?.click()
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span
          className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium"
          style={paletteStyle(value)}
        >
          {label}
        </span>
        <span className="text-xs text-muted-foreground">→ {swatchLabel}</span>
      </div>
      <div role="radiogroup" aria-label={`${label} rengi`} className="flex flex-wrap gap-1">
        {PALETTE_KEYS.map((key) => {
          const selected = !isCustom && key === value
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={BADGE_PALETTE[key].label}
              disabled={disabled}
              onClick={() => onChange(key)}
              className={cn(
                'relative h-6 w-6 rounded-full transition-transform hover:scale-110',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                selected && 'ring-2 ring-foreground ring-offset-2 ring-offset-background',
                disabled && 'cursor-not-allowed opacity-50',
              )}
              style={paletteDotStyle(key)}
              title={BADGE_PALETTE[key].label}
            >
              {selected && (
                <Check
                  className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow"
                  strokeWidth={3}
                />
              )}
            </button>
          )
        })}

        {/* Custom renk swatch'ı */}
        <button
          type="button"
          role="radio"
          aria-checked={isCustom}
          aria-label={isCustom ? `Özel renk: ${value}` : 'Özel renk seç'}
          disabled={disabled}
          onClick={openColorPicker}
          className={cn(
            'relative h-6 w-6 rounded-full transition-transform hover:scale-110',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            isCustom && 'ring-2 ring-foreground ring-offset-2 ring-offset-background',
            disabled && 'cursor-not-allowed opacity-50',
          )}
          style={
            isCustom
              ? paletteDotStyle(value)
              : {
                  background:
                    'conic-gradient(from 180deg, #ef4444, #f59e0b, #22c55e, #06b6d4, #6366f1, #ec4899, #ef4444)',
                }
          }
          title="Özel renk"
        >
          {isCustom ? (
            <Check
              className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow"
              strokeWidth={3}
            />
          ) : (
            <Pipette className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow" />
          )}
          <input
            ref={colorInputRef}
            type="color"
            value={draftHex}
            onChange={(e) => {
              const next = e.target.value
              setDraftHex(next)
              onChange(next)
            }}
            disabled={disabled}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
            tabIndex={-1}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  )
}
