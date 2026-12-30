// Optional browser checks against the running Compose stack.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const axePath = require.resolve('axe-core/axe.min.js', { paths: [__dirname + '/../frontend'] })

const url = 'http://127.0.0.1:3000'
const cases = [
  [['3', 'Add', '5', 'Equals'], { operation: 'add', a: 3, b: 5 }, 8],
  [['4', 'Subtract', '9', 'Equals'], { operation: 'subtract', a: 4, b: 9 }, -5],
  [['Change sign', '2', 'Decimal point', '5', 'Multiply', '4', 'Equals'],
    { operation: 'multiply', a: -2.5, b: 4 }, -10],
  [['7', 'Divide', '2', 'Equals'], { operation: 'divide', a: 7, b: 2 }, 3.5],
  [['2', 'xy – Power', '8', 'Equals'], { operation: 'power', a: 2, b: 8 }, 256],
  [['8', '1', 'Square root'], { operation: 'sqrt', a: 81 }, 9],
  [['2', '5', 'Percent'], { operation: 'percent', a: 25 }, 0.25],
]

for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [375, 667], [320, 568]]) {
  test(`Calculator at ${width} × ${height}`, async t => {
    const browser = await chromium.launch()
    t.after(() => browser.close())
    const mobile = width <= 768
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile })
    page.setDefaultTimeout(5000)
    const button = name => page.getByRole('button', { name, exact: true })
    const display = page.getByLabel('Display')
    const alert = page.getByRole('alert')
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url)
    await display.waitFor()
    await page.evaluate(() => document.fonts.ready)

    async function press(...keys) {
      for (const key of keys) {
        if (mobile) await button(key).tap()
        else await button(key).click()
      }
    }

    async function checkLayout() {
      assert.ok(await page.evaluate(() => {
        const screen = document.querySelector('.screen')
        const output = document.querySelector('output')
        return document.documentElement.scrollWidth <= innerWidth &&
          document.body.scrollHeight <= innerHeight &&
          screen.scrollHeight <= screen.clientHeight + 1 &&
          output.scrollWidth <= output.clientWidth + 1 &&
          [...document.querySelectorAll('button')].every(b => {
            const rect = b.getBoundingClientRect()
            return rect.height >= 44 && rect.width >= 44 && rect.bottom <= innerHeight
          })
      }), 'Expected the controls and display to fit the viewport')
    }

    async function submit(keys, input, expected) {
      const next = page.waitForResponse(url + '/api/calculate')
      await press(...keys)
      const response = await next
      const request = response.request()
      assert.equal(request.method(), 'POST')
      assert.equal(request.headers()['content-type'], 'application/json')
      assert.deepEqual(request.postDataJSON(), input)
      assert.match(response.headers()['content-type'], /^application\/json/)
      const failed = typeof expected === 'string' && !/^-?[0-9]/.test(expected)
      assert.equal(response.status(), failed ? 422 : 200)
      if (failed) assert.deepEqual(await response.json(), { error: expected })
      else assert.equal((await response.text()).trim(), `{"result":${expected}}`)
      await page.locator('[aria-busy="false"]').waitFor()
      assert.equal(await (failed ? alert : display).textContent(), String(expected))
      await checkLayout()
    }

    for (const [keys, input, expected] of cases) {
      await t.test(input.operation, async () => {
        await press('AC – All clear')
        await submit(keys, input, expected)
      })
    }

    await t.test('validation, zero, server errors and correction', async () => {
      await press('AC – All clear', '8', 'Divide', 'Backspace', 'Equals')
      assert.equal(await alert.textContent(), 'Enter a second number.')
      await submit(['0', 'Equals'], { operation: 'divide', a: 8, b: 0 }, 'Cannot divide by zero.')
      await submit(['2', 'Equals'], { operation: 'divide', a: 8, b: 2 }, 4)
      await submit(['Change sign', 'Square root'], { operation: 'sqrt', a: -4 },
        'Cannot take the square root of a negative number.')
      await submit(['Change sign', 'Square root'], { operation: 'sqrt', a: 4 }, 2)
    })

    await t.test('chain and long results', async () => {
      await press('AC – All clear')
      await submit(['2', 'Add', '3', 'Multiply', '4', 'Equals'], { expression: '2+3*4' }, 14)
      await press('AC – All clear')
      await submit(['Open parenthesis', '2', 'Add', '3', 'Close parenthesis', 'Multiply', '4', 'Equals'],
        { expression: '(2+3)*4' }, 20)
      await submit(['1', 'Divide', '3', 'Equals'], { operation: 'divide', a: 1, b: 3 }, '0.' + '3'.repeat(50))
      await submit(['Multiply', '3', 'Equals'],
        { operation: 'multiply', a: 0.3333333333333333, b: 3 }, '0.' + '9'.repeat(50))
    })

    await t.test('exact decimals, unary minus and grouped division by zero', async () => {
      await press('AC – All clear')
      await submit(['0', 'Decimal point', '1', 'Add', '0', 'Decimal point', '2', 'Equals'],
        { operation: 'add', a: 0.1, b: 0.2 }, '0.3')
      await press('AC – All clear')
      await submit(['Subtract', '2', 'xy – Power', '2', 'Equals'], { expression: '-2^2' }, -4)
      await press('AC – All clear')
      await submit(['1', 'Divide', 'Open parenthesis', '2', 'Subtract', '2', 'Close parenthesis', 'Equals'],
        { expression: '1/(2-2)' }, 'Cannot divide by zero.')
    })

    await t.test('percent on a pending operand', async () => {
      await press('AC – All clear', '2', '0', '0', 'Multiply')
      await submit(['1', '0', 'Percent'], { operation: 'percent', a: 10 }, 0.1)
      await submit(['Equals'], { operation: 'multiply', a: 200, b: 0.1 }, 20)
    })

    await t.test('Tab, Enter and Escape', async () => {
      await page.reload()
      await display.waitFor()
      await page.keyboard.type('123')
      await page.keyboard.press('Escape')
      assert.equal(await display.textContent(), '0')
      await page.keyboard.type('9')
      await page.keyboard.press('Tab')
      assert.ok(await button('Square root').evaluate(b => b === document.activeElement))
      await page.keyboard.press('Enter')
      await page.getByText('√(9) =', { exact: true }).waitFor()
      assert.equal(await display.textContent(), '3')
    })

    await t.test('full-width operands and long validation messages', async () => {
      await page.keyboard.press('Escape')
      await page.keyboard.type('123456789012345+123456789012345=')
      await page.getByText('246913578024690', { exact: true }).waitFor()
      assert.ok(await page.locator('.expression').evaluate(el =>
        el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight + 1))
      await checkLayout()

      const error = 'Send one JSON object with an operation and finite numeric operands.'
      await page.route('**/api/calculate', route =>
        route.fulfill({ status: 400, json: { error } }), { times: 1 })
      await page.keyboard.type('12345678r')
      assert.equal(await alert.textContent(), error)
      assert.equal(await display.textContent(), '12345678')
      await checkLayout()
    })

    await t.test('connection loss and retry', async () => {
      await page.route('**/api/calculate', route => route.abort(), { times: 1 })
      await press('AC – All clear', '0', 'Add', '1', 'Equals')
      assert.equal(await alert.textContent(), 'Cannot reach the calculator. Try again.')
      await submit(['Equals'], { operation: 'add', a: 0, b: 1 }, 1)
    })
    await t.test('keyboard order, control spacing and WCAG A/AA checks', async () => {
      await page.reload()
      await display.waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.addScriptTag({ path: axePath })
      const controls = await page.getByRole('button').all()
      for (const control of controls) {
        await page.keyboard.press('Tab')
        assert.ok(await control.evaluate(b =>
          b === document.activeElement && getComputedStyle(b).outlineStyle !== 'none'))
      }
      assert.ok(await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('button')].map(b => b.getBoundingClientRect())
        return boxes.every((a, i) => boxes.slice(i + 1).every(b =>
          b.left >= a.right + 6 || b.top >= a.bottom + 6))
      }))
      for (const keys of [[], ['1', 'Divide', '0', 'Equals'], ['2', 'Equals'], ['AC – All clear']]) {
        await press(...keys)
        if (keys[0] === 'AC – All clear') {
          await page.keyboard.type('9'.repeat(100) + '+' + '1'.repeat(100) + '=')
          await page.getByText(/e\+100$/).waitFor()
          await checkLayout()
        }
        await page.locator('[aria-busy="false"]').waitFor()
        const violations = await page.evaluate(async () => {
          const results = await window.axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
          })
          return results.violations.map(v => [v.id, v.nodes.map(n => n.target)])
        })
        assert.deepEqual(violations, [])
      }
    })
    assert.deepEqual(errors, [])
  })
}
