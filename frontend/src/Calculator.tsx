import { useEffect, useRef, useState } from 'react'
import { useCalculator } from './useCalculator'
import type { Key } from './input'

const shortcuts: Record<string, Key> = {
  Enter: 'equals', '=': 'equals', Escape: 'clear', Backspace: 'backspace',
  Delete: 'delete', '(': '(', ')': ')',
  '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide', '^': 'power',
  '%': 'percent', r: 'sqrt', s: 'sign', '.': '.',
}

function BackspaceIcon() {
  return (
    <svg aria-hidden="true" width="27" height="24" viewBox="0 0 28 24" fill="none"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H10l-8-9z" />
      <path d="m13 9 6 6m0-6-6 6" />
    </svg>
  )
}

export default function Calculator() {
  const { display, expression, selected, error, busy, press, paste, isResult } = useCalculator()

  const [shortcutsEnabled, setShortcutsEnabled] = useState(true)
  const output = useRef<HTMLOutputElement | null>(null)
  const restoreFocus = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    const element = output.current
    if (element) element.scrollTop = isResult ? 0 : element.scrollHeight
  }, [display, isResult])

  useEffect(() => {
    if (busy || !restoreFocus.current) return
    if (document.activeElement === document.body) restoreFocus.current.focus()
    restoreFocus.current = null
  }, [busy])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (!shortcutsEnabled && event.key.length === 1) return
      if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) return
      const key = /^\d$/.test(event.key) ? event.key as Key : shortcuts[event.key]
      if (!key) return
      event.preventDefault()
      void press(key)
    }
    function onPaste(event: ClipboardEvent) {
      event.preventDefault()
      paste(event.clipboardData?.getData('text/plain') ?? '')
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('paste', onPaste)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('paste', onPaste)
    }
  }, [press, paste, shortcutsEnabled])

  function button(key: Key, label: React.ReactNode, name?: string, style = '') {
    return (
      <button key={key} aria-label={name} className={style}
        data-selected={key === selected}
        onClick={event => {
          // Keep Enter available for equals after pointer input.
          if (event.detail > 0) event.currentTarget.blur()
          restoreFocus.current = event.detail === 0 ? event.currentTarget : null
          void press(key)
        }}>
        {label}
      </button>
    )
  }

  return (
    <main>
      <section className="calculator" aria-label="Calculator">
        <header>
          <h1><span className="stripes" aria-hidden="true" />Calculator</h1>
          <div className="solar" aria-hidden="true" />
        </header>
        <div className="screen" aria-busy={busy}>
          {error
            ? <div role="alert">{error}</div>
            : <div className="expression" tabIndex={expression.length > 28 ? 0 : undefined}>
                {busy ? 'Calculating…' : expression}
              </div>}
          <output ref={output} aria-label="Display" aria-atomic="true"
            tabIndex={display.length > 22 ? 0 : undefined}
            className={display.length > 12 ? 'long' : display.length > 8 ? 'medium' : ''}>
            {display}
          </output>
        </div>
        <fieldset disabled={busy} aria-label="Keypad">
          <div className="functions">
            {button('sqrt', '√', 'Square root')}
            {button('power', <span>x<sup>y</sup></span>, 'xy – Power')}
            {button('percent', '%', 'Percent')}
            {button('(', '(', 'Open parenthesis')}
            {button(')', ')', 'Close parenthesis')}
          </div>
          <div className="keypad">
            {button('clear', 'AC', 'AC – All clear', 'clear')}
            {button('sign', '±', 'Change sign')}
            {button('backspace', <BackspaceIcon />, 'Backspace')}
            {button('divide', '÷', 'Divide', 'operator')}
            {button('7', '7')}{button('8', '8')}{button('9', '9')}
            {button('multiply', '×', 'Multiply', 'operator')}
            {button('4', '4')}{button('5', '5')}{button('6', '6')}
            {button('subtract', '−', 'Subtract', 'operator')}
            {button('1', '1')}{button('2', '2')}{button('3', '3')}
            {button('add', '+', 'Add', 'operator')}
            {button('0', '0', '0', 'zero')}
            {button('.', '.', 'Decimal point')}
            {button('equals', '=', 'Equals', 'equals')}
          </div>
        </fieldset>
      </section>
      <div className="shortcuts">
        <label>
          <input type="checkbox" checked={shortcutsEnabled}
            onChange={event => setShortcutsEnabled(event.target.checked)} />
          Shortcuts
        </label>
        <span><kbd>Enter</kbd> Calculate</span>
        <span><kbd>Esc</kbd> Clear</span>
      </div>
    </main>
  )
}
