import type { Binary, Unary } from './api'

export const symbols = { add: '+', subtract: '-', multiply: '*', divide: '/', power: '^' }
export type EditKey = 'clear' | 'delete' | 'backspace' | 'sign' | '.' | '(' | ')' | `${number}`
export type Key = Binary | Unary | 'equals' | EditKey

export type Input = {
  // Tokens before the current operand. A closed group is one editable operand.
  tokens: string[]
  entry: string
  completed: string
}

export const initial: Input = { tokens: [], entry: '', completed: '' }
const digitLimit = 100

export function isBinary(key: Key): key is Binary {
  return Object.hasOwn(symbols, key)
}

export function pretty(expression: string) {
  return expression.replaceAll('*', '×').replaceAll('/', '÷').replaceAll('-', '−')
}

export function pasteNumber(text: string): string {
  const value = text.trim()
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value)) throw new Error('Paste one decimal number.')
  if (value.replace(/\D/g, '').length > digitLimit) throw new Error('Enter up to 100 digits.')
  const unsigned = value.replace(/^[+-]/, '').replace(/^0+(?=\d)/, '')
  const sign = value.startsWith('-') ? '-' : ''
  return sign + (unsigned.startsWith('.') ? '0' + unsigned : unsigned)
}

export function checkLength(input: Input) {
  if (input.tokens.join('').length + input.entry.length > 3000) {
    throw new Error('Expression too long. Press AC to reset.')
  }
  return input
}

export function edit(input: Input, key: EditKey | Binary): Input {
  const { entry, completed, tokens } = input
  const empty = !entry || entry === '-'
  const group = entry.endsWith(')')
  const current = completed ? '' : entry

  if (key === 'clear') return initial
  if (key === 'delete') return { ...initial, tokens }
  if (key === 'sign') {
    const signed = entry.startsWith('-') ? entry.slice(1) : '-' + (entry || '0')
    return { tokens, entry: signed, completed: completed ? `±(${entry})` : '' }
  }
  if (key === 'backspace') {
    if (!entry) return input
    if (group) return { ...initial, tokens }
    return { tokens, entry: current.slice(0, -1), completed: '' }
  }
  if (key === '(') {
    if (current && current !== '-') throw new Error('Enter an operator before (.')
    return { tokens: [...tokens, current + '('], entry: '', completed: '' }
  }
  if (key === ')') {
    const start = tokens.findLastIndex(token => token.endsWith('('))
    if (start < 0) throw new Error('No matching opening parenthesis.')
    if (empty) throw new Error('Complete the group first.')
    return {
      tokens: tokens.slice(0, start),
      entry: tokens.slice(start).join('') + entry + ')',
      completed: '',
    }
  }
  if (isBinary(key)) {
    const operator = symbols[key]
    if (empty) {
      if (key === 'subtract') return { tokens, entry: '-', completed: '' }
      if (!tokens.length || tokens.at(-1)?.endsWith('(')) throw new Error('Enter a number first.')
      return { tokens: [...tokens.slice(0, -1), operator], entry: '', completed: '' }
    }
    // A completed negative result acts as a single base when reused.
    const left = completed && entry.startsWith('-') && key === 'power' ? '(' + entry + ')' : entry
    return { tokens: [...tokens, left, operator], entry: '', completed: '' }
  }
  if (group && !completed) throw new Error('Enter an operator after ).')
  if (key === '.') {
    if (current.includes('.')) return input
    const prefix = !current || current === '-' ? current + '0' : current
    return { tokens, entry: prefix + '.', completed: '' }
  }
  if (current.replace(/\D/g, '').length >= digitLimit) throw new Error('Enter up to 100 digits.')
  return { tokens, entry: current.replace(/^(-?)0$/, '$1') + key, completed: '' }
}
