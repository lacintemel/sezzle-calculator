import { useEffect } from 'react'
import { useCalculator, type Key } from './useCalculator'

const shortcuts: Record<string, Key> = {
  Enter: 'equals', '=': 'equals', Escape: 'clear', Backspace: 'backspace',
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
  const { display, expression, selected, error, busy, press } = useCalculator()

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) return
      const key = /^\d$/.test(event.key) ? event.key as Key : shortcuts[event.key]
      if (!key) return
      event.preventDefault()
      void press(key)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [press])

  function button(key: Key, label: React.ReactNode, name?: string, style = '') {
    return (
      <button key={key} aria-label={name} className={style}
        data-selected={key === selected}
        onClick={event => {
          // Keep Enter available for equals after pointer input.
          if (event.detail > 0) event.currentTarget.blur()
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
            : <div className="expression">{busy ? 'Calculating…' : expression}</div>}
          <output aria-label="Display" className={display.length > 12 ? 'long' : display.length > 8 ? 'medium' : ''}>
            {display}
          </output>
        </div>
        <fieldset disabled={busy} aria-label="Keypad">
          <div className="functions">
            {button('sqrt', '√', 'Square root')}
            {button('power', <span>x<sup>y</sup></span>, 'Power')}
            {button('percent', '%', 'Percent')}
          </div>
          <div className="keypad">
            {button('clear', 'AC', 'All clear', 'clear')}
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
        <span><kbd>Enter</kbd> Calculate</span>
        <span><kbd>Esc</kbd> Clear</span>
      </div>
    </main>
  )
}
