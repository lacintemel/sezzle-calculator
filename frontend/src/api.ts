export type Binary = 'add' | 'subtract' | 'multiply' | 'divide' | 'power'
export type Unary = 'sqrt' | 'percent'

type Calculation =
  | { operation: Binary; a: number; b: number }
  | { operation: Unary; a: number }

export async function calculate(input: Calculation): Promise<number> {
  let response: Response
  try {
    response = await fetch('/api/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    throw new Error('Cannot reach the calculator. Try again.')
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error.trim() : ''
    throw new Error(message || 'Calculation failed. Try again.')
  }
  if (!Number.isFinite(data?.result) || 'error' in data) {
    throw new Error('Invalid response from the calculator.')
  }
  return data.result
}
