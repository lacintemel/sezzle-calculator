import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { calculate } from './api'

const request = vi.fn<typeof fetch>()
const input = { operation: 'divide', a: -0.5, b: 2 } as const

beforeEach(() => {
  vi.stubGlobal('fetch', request)
})

afterEach(() => {
  request.mockReset()
  vi.unstubAllGlobals()
})

it('posts JSON and returns the numeric value supplied by the service', async () => {
  request.mockResolvedValue(Response.json({ result: 0 }))
  await expect(calculate(input)).resolves.toBe(0)
  expect(request).toHaveBeenCalledTimes(1)
  const [url, options] = request.mock.calls[0]
  expect(url).toBe('/api/calculate')
  expect(options?.method).toBe('POST')
  expect(new Headers(options?.headers).get('Content-Type')).toBe('application/json')
  expect(JSON.parse(String(options?.body))).toEqual(input)
})

it.each([400, 422, 500])('surfaces the server message for HTTP %i', async status => {
  request.mockResolvedValue(Response.json({ error: 'Server message' }, { status }))
  await expect(calculate(input)).rejects.toThrow('Server message')
})

it.each(['', '   ', null, 12])('uses a readable fallback for error %j', async error => {
  request.mockResolvedValue(Response.json({ error }, { status: 503 }))
  await expect(calculate(input)).rejects.toThrow('Calculation failed. Try again.')
})

it.each([
  'not JSON', 'null', '{}', '{"result":null}', '{"result":"3"}', '{"result":1e999}',
  '{"result":5,"error":"Failed"}',
])('rejects an invalid success body %s', async body => {
  request.mockResolvedValue(new Response(body, { headers: { 'Content-Type': 'application/json' } }))
  await expect(calculate(input)).rejects.toThrow('Invalid response from the calculator.')
})

it.each([new TypeError('offline'), new DOMException('Timed out', 'TimeoutError')])(
  'reports a transport failure (%s)', async error => {
    request.mockRejectedValue(error)
    await expect(calculate(input)).rejects.toThrow('Cannot reach the calculator. Try again.')
  },
)
