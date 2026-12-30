import { isLosslessNumber, LosslessNumber, parse, stringify } from 'lossless-json'

export type Binary = 'add' | 'subtract' | 'multiply' | 'divide' | 'power'
export type Unary = 'sqrt' | 'percent'

type Calculation =
  | { operation: Binary; a: string; b: string }
  | { operation: Unary; a: string }
  | { expression: string }

// Keep decimal tokens as text even when the API uses JSON numbers.
function requestBody(input: Calculation) {
  if ('expression' in input) return JSON.stringify(input)
  const a = new LosslessNumber(input.a)
  return stringify({ operation: input.operation, a, ...('b' in input && { b: new LosslessNumber(input.b) }) })
}

export async function calculate(input: Calculation): Promise<string> {
  const body = requestBody(input)
  let response: Response
  let text: string
  try {
    response = await fetch('/api/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(8000),
    })
    text = await response.text()
  } catch {
    throw new Error('Cannot reach the calculator. Try again.')
  }

  let data: { error?: unknown; result?: unknown } | null
  try {
    data = parse(text) as typeof data
  } catch {
    data = null
  }
  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error.trim() : ''
    throw new Error(message || 'Calculation failed. Try again.')
  }
  if (!data || !isLosslessNumber(data.result) || 'error' in data) {
    throw new Error('Invalid response from the calculator.')
  }
  const result = data.result.toString()
  if (Math.abs(Number(result.split(/[eE]/)[1] ?? 0)) > 500) {
    throw new Error('Invalid response from the calculator.')
  }
  return result
}
