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
  ['Power', 'power', 64],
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
  await user.keyboard('1234567890123456')
  expect(screen.getByRole('alert')).toHaveTextContent('15 digits')
  expect(display().textContent).toBe('123456789012345')
  await user.keyboard('+{Enter}')
  expect(screen.getByRole('alert')).toHaveTextContent('second number')
  expect(fetchMock).not.toHaveBeenCalled()
})

it('replaces a pending operator and uses each server result for chaining', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValueOnce(Response.json({ result: 0.3333333333333333 }))
    .mockResolvedValueOnce(Response.json({ result: 1 }))
  await user.keyboard('1+/3*')
  await screen.findByText('0.333333333333 ×')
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
