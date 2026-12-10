import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'

interface NumberFieldProps {
  label: string
  value: number
  onCommit: (value: number) => void
  min?: number
  max?: number
  step?: number
  decimals?: number
  unit?: string
  disabled?: boolean
}

function formatValue(value: number, decimals: number): string {
  return value.toFixed(decimals)
}

export function NumberField({
  label,
  value,
  onCommit,
  min = -9999,
  max = 9999,
  step = 0.01,
  decimals = 2,
  unit,
  disabled
}: NumberFieldProps) {
  const [text, setText] = useState(() => formatValue(value, decimals))

  useEffect(() => {
    setText(formatValue(value, decimals))
  }, [value, decimals])

  const commit = () => {
    const parsed = Number.parseFloat(text.replace(',', '.'))
    if (!Number.isFinite(parsed)) {
      setText(formatValue(value, decimals))
      return
    }
    const clamped = Math.min(max, Math.max(min, parsed))
    onCommit(clamped)
    setText(formatValue(clamped, decimals))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur()
    } else if (event.key === 'Escape') {
      setText(formatValue(value, decimals))
      event.currentTarget.blur()
    }
  }

  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="field-input">
        <input
          type="number"
          inputMode="decimal"
          value={text}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(event) => setText(event.target.value)}
          onBlur={commit}
          onKeyDown={handleKeyDown}
        />
        {unit ? <span className="field-unit">{unit}</span> : null}
      </span>
    </label>
  )
}
