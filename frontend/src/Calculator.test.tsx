import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Calculator from './Calculator'

const fetchMock = vi.fn<typeof fetch>()
const display = () => screen.getByLabelText('Display')
const button = (name: string) => screen.getByRole('button', { name })

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  render(<Calculator />)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

it.each([
  ['Add', 'add', 10],
  ['Subtract', 'subtract', 6],
  ['Multiply', 'multiply', 16],
  ['Divide', 'divide', 4],
  ['xy – Power', 'power', 64],
] as const)('sends both operands for %s and displays the response', async (name, operation, result) => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValue(Response.json({ result }))
  expect(display()).toHaveTextContent('0')
  for (const key of ['8', name, '2', 'Equals']) await user.click(button(key))

  expect(fetchMock).toHaveBeenCalledWith('/api/calculate', expect.objectContaining({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation, a: 8, b: 2 }),
  }))
  expect(display().textContent).toBe(String(result))
  await user.click(button('5'))
  expect(display().textContent).toBe('5')
})

it.each([
  ['Square root', 'sqrt', 5],
  ['Percent', 'percent', 0.25],
] as const)('calculates %s immediately with just one operand', async (name, operation, result) => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValue(Response.json({ result }))
  await user.keyboard('25')
  await user.click(button(name))
  expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ operation, a: 25 })
  expect(display().textContent).toBe(String(result))
})

it('edits signed decimals, ignores duplicate decimal points and clears', async () => {
  const user = userEvent.setup()
  await user.keyboard('s00..75{Backspace}')
  expect(display().textContent).toBe('-0.7')
  await user.click(button('Change sign'))
  expect(display().textContent).toBe('0.7')
  await user.keyboard('+2{Escape}')
  expect(display().textContent).toBe('0')
  expect(fetchMock).not.toHaveBeenCalled()
})

it('limits input and requires a second operand before sending', async () => {
  const user = userEvent.setup()
  await user.keyboard('1'.repeat(101))
  expect(screen.getByRole('alert')).toHaveTextContent('100 digits')
  expect(display().textContent).toBe('1'.repeat(100))
  await user.keyboard('+{Enter}')
  expect(screen.getByRole('alert')).toHaveTextContent('second number')
  expect(fetchMock).not.toHaveBeenCalled()
})

it('replaces a pending operator and uses each server result for chaining', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValueOnce(Response.json({ result: 0.3333333333333333 }))
    .mockResolvedValueOnce(Response.json({ result: 1 }))
  await user.keyboard('1+/3=')
  await screen.findByText('1 ÷ 3 =')
  await user.keyboard('*')
  expect(screen.getByText('0.3333333333333333 ×')).toBeVisible()
  await user.keyboard('3=')
  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
    operation: 'multiply', a: 0.3333333333333333, b: 3,
  })
  expect(display().textContent).toBe('1')
})

it('preserves the pending calculation after a server error so it can be corrected', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValueOnce(Response.json({ error: 'Cannot divide by zero.' }, { status: 422 }))
    .mockResolvedValueOnce(Response.json({ result: 4 }))
  await user.keyboard('8/0{Enter}')
  expect(screen.getByRole('alert')).toHaveTextContent('Cannot divide by zero.')
  await user.keyboard('2{Enter}')
  expect(screen.queryByRole('alert')).toBeNull()
  expect(display().textContent).toBe('4')
})

it('shows a network failure and re-enables the keypad', async () => {
  fetchMock.mockRejectedValue(new TypeError('offline'))
  await userEvent.setup().keyboard('2+2=')
  expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the calculator')
  expect(button('Equals')).toBeEnabled()
})

it.each([
  [502, 'Calculation failed'],
  [200, 'Invalid response'],
] as const)('handles a non-JSON response with status %s', async (status, message) => {
  fetchMock.mockResolvedValue(new Response('not JSON', { status }))
  await userEvent.setup().keyboard('9r')
  expect(screen.getByRole('alert')).toHaveTextContent(message)
})

it('blocks duplicate submissions until the request settles', async () => {
  const user = userEvent.setup()
  let resolve!: (response: Response) => void
  fetchMock.mockReturnValue(new Promise<Response>(done => { resolve = done }))
  await user.keyboard('6+1==')
  expect(button('Equals')).toBeDisabled()
  expect(fetchMock).toHaveBeenCalledTimes(1)
  resolve(Response.json({ result: 7 }))
  await screen.findByText('6 + 1 =')
  expect(display().textContent).toBe('7')
})

it('starts a new decimal after a signed scientific result', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValue(Response.json({ result: 1e21 }))
  await user.keyboard('10^21=')
  await screen.findByText('10 ^ 21 =')
  await user.keyboard('s.5')
  expect(display().textContent).toBe('0.5')
})

it('supports Tab navigation and native button activation with Enter', async () => {
  const user = userEvent.setup()
  await user.keyboard('9')
  await user.tab()
  expect(button('Square root')).toHaveFocus()
  fetchMock.mockResolvedValue(Response.json({ result: 3 }))
  await user.keyboard('{Enter}')
  expect(display().textContent).toBe('3')
})

it('keeps Enter as the equals shortcut after pointer input', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValue(Response.json({ result: 6 }))
  for (const key of ['2', 'Add', '4']) await user.click(button(key))
  await user.keyboard('{Enter}')
  expect(display().textContent).toBe('6')
})

it('keeps a missing operand empty on Backspace and accepts an explicit zero', async () => {
  const user = userEvent.setup()
  await user.keyboard('4*{Backspace}=')
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a second number.')
  expect(fetchMock).not.toHaveBeenCalled()
  fetchMock.mockResolvedValue(Response.json({ result: 0 }))
  await user.keyboard('0=')
  expect(display().textContent).toBe('0')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('requires an entry for square root and lets the user correct a negative operand', async () => {
  const user = userEvent.setup()
  await user.keyboard('2+r')
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a second number.')
  expect(fetchMock).not.toHaveBeenCalled()
  fetchMock.mockResolvedValueOnce(Response.json({
    error: 'Cannot take the square root of a negative number.',
  }, { status: 422 }))
    .mockResolvedValueOnce(Response.json({ result: 3 }))
    .mockResolvedValueOnce(Response.json({ result: 5 }))
  await user.keyboard('s9r')
  expect(screen.getByRole('alert')).toHaveTextContent('square root of a negative number')
  expect(display().textContent).toBe('-9')
  await user.keyboard('sr')
  expect(display().textContent).toBe('3')
  await user.keyboard('=')
  expect(display().textContent).toBe('5')
})

it('shows a busy indicator and displays the actual API value after a retry', async () => {
  const user = userEvent.setup()
  fetchMock.mockRejectedValueOnce(new TypeError('offline'))
  await user.keyboard('0+1=')
  expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach')
  let resolve!: (response: Response) => void
  fetchMock.mockReturnValue(new Promise<Response>(done => { resolve = done }))
  await user.keyboard('=')
  expect(screen.getByText('Calculating…')).toBeVisible()
  expect(button('Add')).toBeDisabled()
  resolve(Response.json({ result: 42 }))
  await screen.findByText('0 + 1 =')
  expect(display().textContent).toBe('42')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('ignores unrelated shortcuts and shows a fallback for a blank server error', async () => {
  const user = userEvent.setup()
  await user.keyboard('xyz{Control>}s{/Control}=')
  expect(display().textContent).toBe('0')
  expect(fetchMock).not.toHaveBeenCalled()
  fetchMock.mockResolvedValue(Response.json({ error: '  ' }, { status: 503 }))
  await user.keyboard('1+2=')
  expect(screen.getByRole('alert')).toHaveTextContent('Calculation failed. Try again.')
})

it.each([
  ['2+3*4', '14'], ['(2+3)*4', '20'], ['10-2*3', '4'], ['8/2*2', '8'],
  ['10-3-2', '5'], ['2^3^2', '512'], ['-2^2', '-4'], ['(-2)^2', '4'],
  ['2*(3+(4-1))', '12'],
])('submits %s as a single unevaluated expression', async (expression, result) => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValue(new Response(`{"result":${result}}`))
  await user.keyboard(expression)
  expect(fetchMock).not.toHaveBeenCalled()
  await user.keyboard('=')
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ expression })
  expect(display().textContent).toBe(result)
})

it('edits a pending operand with Delete, Backspace and leading zeros', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValue(Response.json({ result: -3 }))
  await user.keyboard('0002+*35{Delete}-001..55{Backspace}=')
  expect(fetchMock.mock.calls[0][1]?.body).toBe('{"operation":"multiply","a":2,"b":-1.5}')
  expect(display().textContent).toBe('-3')
  await user.keyboard('{Backspace}')
  expect(display().textContent).toBe('0')
})

it('ignores empty or repeated equals and starts fresh on a new number', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValue(Response.json({ result: 4 }))
  await user.keyboard('==2+2===')
  expect(display().textContent).toBe('4')
  expect(fetchMock).toHaveBeenCalledTimes(1)
  await user.keyboard('07')
  expect(display().textContent).toBe('7')
})

it.each(['1+2', '1e5', '1.2.3', 'NaN', 'a9', '9'.repeat(101)])(
  'rejects invalid paste %s without losing the operand', async text => {
    const user = userEvent.setup()
    await user.keyboard('4')
    await user.paste(text)
    expect(screen.getByRole('alert')).toBeVisible()
    expect(display().textContent).toBe('4')
    expect(fetchMock).not.toHaveBeenCalled()
  },
)

it('accepts signed decimal paste and reuses a long result without rounding', async () => {
  const user = userEvent.setup()
  const value = '9007199254740993.000001'
  fetchMock.mockResolvedValueOnce(new Response(`{"result":${value}}`))
    .mockResolvedValueOnce(Response.json({ result: 0 }))
  await user.paste('  009007199254740993.000001 ')
  await user.keyboard('+0=')
  expect(display().textContent).toBe(value)
  await user.keyboard('+')
  await user.paste('-' + value)
  await user.keyboard('=')
  expect(fetchMock.mock.calls[1][1]?.body).toBe(`{"operation":"add","a":${value},"b":-${value}}`)
  expect(display().textContent).toBe('0')
})

it.each(['(1+2=', '1)', '()', '2(', '(2)3', '4+-=', '+', 'r'])(
  'rejects incomplete or invalid input %s and clears it with AC', async keys => {
    const user = userEvent.setup()
    await user.keyboard(keys)
    expect(screen.getByRole('alert')).toBeVisible()
    expect(fetchMock).not.toHaveBeenCalled()
    await user.click(button('AC – All clear'))
    expect(display().textContent).toBe('0')
    expect(screen.queryByRole('alert')).toBeNull()
  },
)

it('recovers from an invalid exponent without losing the expression', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValueOnce(Response.json({ error: 'The result is not a real number.' }, { status: 422 }))
    .mockResolvedValueOnce(Response.json({ result: 4 }))
  await user.keyboard('(-2)^.5=')
  expect(screen.getByRole('alert')).toHaveTextContent('not a real number')
  await user.keyboard('{Delete}2=')
  expect(fetchMock.mock.calls[1][1]?.body).toBe('{"expression":"(-2)^2"}')
  expect(display().textContent).toBe('4')
})

it('can disable character shortcuts without blocking keypad activation', async () => {
  const user = userEvent.setup()
  await user.click(screen.getByRole('checkbox', { name: 'Shortcuts' }))
  await user.keyboard('5+6=r')
  expect(fetchMock).not.toHaveBeenCalled()
  expect(display().textContent).toBe('0')
  await user.click(button('7'))
  expect(display().textContent).toBe('7')
})

it('normalizes a pasted fraction and toggles its sign', async () => {
  const user = userEvent.setup()
  await user.paste('-.25')
  expect(display().textContent).toBe('-0.25')
  await user.keyboard('s')
  expect(display().textContent).toBe('0.25')
})

it('treats a completed negative answer as one operand when raising it to a power', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValueOnce(Response.json({ result: -2 }))
    .mockResolvedValueOnce(Response.json({ result: 4 }))
  await user.keyboard('2-4=')
  expect(display().textContent).toBe('-2')
  await user.keyboard('^2=')
  expect(fetchMock.mock.calls[1][1]?.body).toBe('{"expression":"(-2)^2"}')
  expect(display().textContent).toBe('4')
})

it('evaluates a grouped square root through the expression API', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValue(Response.json({ result: 3 }))
  await user.keyboard('(4+5)r')
  expect(fetchMock.mock.calls[0][1]?.body).toBe('{"expression":"sqrt((4+5))"}')
  expect(display().textContent).toBe('3')
})
