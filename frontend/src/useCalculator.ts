import { useState } from 'react'
import { calculate, type Binary, type Unary } from './api'

const symbols = { add: '+', subtract: '−', multiply: '×', divide: '÷', power: '^' }
type Pending = { left: string; operation: Binary }
type EditKey = 'clear' | 'backspace' | 'sign' | '.' | `${number}`
export type Key = Binary | Unary | 'equals' | EditKey

function isBinary(key: Key): key is Binary {
  return Object.hasOwn(symbols, key)
}

// Keep the full API value for subsequent requests, even when the display rounds.
function format(value: string) {
  if (value.length <= 17) return value
  const rounded = Number(Number(value).toPrecision(12))
  return Number.isFinite(rounded) ? String(rounded) : Number(value).toExponential(11)
}

export function useCalculator() {
  const [entry, setEntry] = useState('0')
  const [pending, setPending] = useState<Pending | null>(null)
  const [completed, setCompleted] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const prefix = pending ? `${format(pending.left)} ${symbols[pending.operation]}` : ''
  const value = format(entry)

  function edit(key: EditKey) {
    setCompleted('')
    if (key === 'clear') {
      setPending(null)
      setEntry('0')
    } else if (key === 'sign') {
      const current = entry || '0'
      setEntry(current.startsWith('-') ? current.slice(1) : '-' + current)
      if (completed) setCompleted(`±(${value})`)
    } else if (key === 'backspace') {
      if (!entry) return
      const shortened = completed ? '' : entry.slice(0, -1)
      setEntry(!shortened || shortened === '-' ? '0' : shortened)
    } else {
      const current = completed ? '' : entry
      if (key === '.') {
        if (!current.includes('.')) setEntry((current || '0') + '.')
      } else if (current.replace(/\D/g, '').length >= 15) {
        setError('Enter up to 15 digits.')
      } else {
        setEntry(current.replace(/^(-?)0$/, '$1') + key)
      }
    }
  }

  function startOperation(left: string, operation: Binary) {
    setPending({ left, operation })
    setEntry('')
    setCompleted('')
  }

  async function press(key: Key) {
    if (busy) return
    setError('')
    if (isBinary(key)) {
      // Before the second number is entered, another operator replaces the first.
      if (!pending || !entry) return startOperation(pending?.left ?? entry, key)
    } else if (key === 'equals') {
      if (!pending) return
    } else if (key !== 'sqrt' && key !== 'percent') {
      return edit(key)
    }
    if (!entry) {
      setError('Enter a second number.')
      return
    }

    setBusy(true)
    try {
      if (key === 'sqrt' || key === 'percent') {
        const result = await calculate({ operation: key, a: Number(entry) })
        setEntry(String(result))
        setCompleted(key === 'sqrt' ? `√(${value}) =` : `${value}% =`)
      } else if (pending) {
        const result = await calculate({
          operation: pending.operation,
          a: Number(pending.left),
          b: Number(entry),
        })
        if (key !== 'equals') return startOperation(String(result), key)
        setPending(null)
        setEntry(String(result))
        setCompleted(`${prefix} ${value} =`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Calculation failed.')
    } finally {
      setBusy(false)
    }
  }

  return {
    display: value || format(pending?.left ?? '0'),
    expression: prefix || completed,
    selected: pending?.operation,
    busy, error, press,
  }
}
