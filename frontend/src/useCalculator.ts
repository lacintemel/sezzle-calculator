import { useState } from 'react'
import { calculate, type Binary, type Unary } from './api'
import { edit, initial, missing, pasteNumber, pretty, symbols, type Input, type Key } from './input'

const operations = new Map(Object.entries(symbols).map(([key, symbol]) => [symbol, key as Binary]))

function submit({ tokens, entry }: Input, key: Unary | 'equals') {
  const right = entry.replace(/\.$/, '')
  if (key !== 'equals') {
    return right.endsWith(')')
      ? calculate({ expression: `${key}(${right})` })
      : calculate({ operation: key, a: right })
  }

  // Preserve the original API for single operations. Go parses all other expressions.
  const [left, operator] = tokens
  const operation = operations.get(operator)
  if (tokens.length === 2 && operation && !left.includes('(') && !right.includes('(')
    && !(operation === 'power' && left.startsWith('-'))) {
    return calculate({ operation, a: left.replace(/\.$/, ''), b: right })
  }
  return calculate({ expression: tokens.join('') + right })
}

export function useCalculator() {
  const [input, setInput] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { tokens, entry, completed } = input
  const prefix = pretty(tokens.join(' '))

  function paste(text: string) {
    if (busy) return
    try {
      setInput({ tokens, entry: pasteNumber(text), completed: '' })
      setError('')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function press(key: Key) {
    if (busy) return
    setError('')
    try {
      if (key !== 'equals' && key !== 'sqrt' && key !== 'percent') {
        const next = edit(input, key)
        if (next.tokens.join('').length + next.entry.length > 3000) {
          throw new Error('Expression too long. Press AC to reset.')
        }
        setInput(next)
        return
      }

      if (!entry || entry === '-') {
        if (tokens.length || key !== 'equals') setError(tokens.length ? missing : 'Enter a number first.')
        return
      }
      if (key === 'equals') {
        if (tokens.some(token => token.endsWith('('))) throw new Error('Close the open parenthesis.')
        if (!tokens.length && !entry.endsWith(')')) return
      }

      setBusy(true)
      const result = await submit(input, key)
      const label = key === 'sqrt' ? `√(${entry})` : key === 'percent' ? `${entry}%` : `${prefix} ${entry}`.trim()
      setInput({ tokens: key === 'equals' ? [] : tokens, entry: result, completed: label + ' =' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Calculation failed.')
    } finally {
      setBusy(false)
    }
  }

  return {
    display: entry || (tokens.at(-1)?.endsWith('(') ? '0' : tokens.at(-2)) || '0',
    expression: prefix || completed,
    selected: operations.get(tokens.at(-1) ?? ''),
    busy, error, press, paste,
  }
}
