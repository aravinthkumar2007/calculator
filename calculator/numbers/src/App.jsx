
import { useState } from 'react'
import './App.css'

const buttons = [
  { label: 'AC', type: 'action', value: 'AC' },
  { label: 'DEL', type: 'action', value: 'DEL' },
  { label: '%', type: 'operator', value: '%' },
  { label: '÷', type: 'operator', value: '/' },
  { label: '7', type: 'number', value: '7' },
  { label: '8', type: 'number', value: '8' },
  { label: '9', type: 'number', value: '9' },
  { label: '×', type: 'operator', value: '*' },
  { label: '4', type: 'number', value: '4' },
  { label: '5', type: 'number', value: '5' },
  { label: '6', type: 'number', value: '6' },
  { label: '−', type: 'operator', value: '-' },
  { label: '1', type: 'number', value: '1' },
  { label: '2', type: 'number', value: '2' },
  { label: '3', type: 'number', value: '3' },
  { label: '+', type: 'operator', value: '+' },
  { label: '0', type: 'number', value: '0', wide: true },
  { label: '.', type: 'number', value: '.' },
  { label: '=', type: 'equals', value: '=' },
]

function isOperator(char) {
  return ['+', '-', '*', '/', '%'].includes(char)
}

function formatExpression(expr) {
  return expr
    .replaceAll('/', '÷')
    .replaceAll('*', '×')
    .replaceAll('-', '−')
}

function calculate(expr) {
  if (!expr) return ''
  let sanitized = expr
  // convert percentages like 50% -> (50/100)
  sanitized = sanitized.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
  // disallow trailing operators
  while (sanitized.length > 0 && isOperator(sanitized[sanitized.length - 1])) {
    sanitized = sanitized.slice(0, -1)
  }
  if (!sanitized) return ''
  if (!/^[0-9+\-*/().\s]+$/.test(sanitized)) return 'Error'
  try {
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${sanitized})`)()
    if (typeof result !== 'number' || !Number.isFinite(result)) return 'Error'
    const rounded = Math.round(result * 1000000000) / 1000000000
    return String(rounded)
  } catch {
    return 'Error'
  }
}

export default function App() {
  const [expression, setExpression] = useState('')
  const [result, setResult] = useState('0')
  const [justEvaluated, setJustEvaluated] = useState(false)

  const handlePress = (value) => {
    if (value === 'AC') {
      setExpression('')
      setResult('0')
      setJustEvaluated(false)
      return
    }

    if (value === 'DEL') {
      if (justEvaluated) {
        setExpression('')
        setResult('0')
        setJustEvaluated(false)
        return
      }
      const next = expression.slice(0, -1)
      setExpression(next)
      setResult(next ? formatExpression(next) : '0')
      return
    }

    if (value === '=') {
      const evalResult = calculate(expression)
      if (evalResult === '' || evalResult === 'Error') {
        setResult(evalResult || '0')
        setJustEvaluated(true)
        return
      }
      setResult(evalResult)
      setExpression(evalResult)
      setJustEvaluated(true)
      return
    }

    setExpression((prev) => {
      let next = prev

      if (justEvaluated) {
        // start fresh when typing a number after equals, but keep result for operators
        if (/[0-9.]/.test(value)) {
          next = ''
        } else if (isOperator(value)) {
          next = prev || '0'
        }
        setJustEvaluated(false)
      }

      const last = next.slice(-1)

      // prevent invalid operator sequences
      if (isOperator(value)) {
        if (!next && value !== '-') return next
        if (isOperator(last)) {
          // allow minus after * or / for negative numbers
          if (value === '-' && (last === '*' || last === '/')) {
            next = next + value
          } else {
            // replace previous operator (also handle cases like "*-")
            if ((last === '-' && (next.slice(-2, -1) === '*' || next.slice(-2, -1) === '/')) && isOperator(value)) {
              next = next.slice(0, -2) + value
            } else {
              next = next.slice(0, -1) + value
            }
          }
          setResult(formatExpression(next) || '0')
          return next
        }
      }

      // decimal handling: avoid multiple decimals in the same number
      if (value === '.') {
        const parts = next.split(/[+\-*/%]/)
        const current = parts[parts.length - 1]
        if (current.includes('.')) return next
        if (current === '') next = next + '0'
      }

      // prevent leading zeros like 0123
      if (/[0-9]/.test(value)) {
        const parts = next.split(/[+\-*/%]/)
        const current = parts[parts.length - 1]
        if (current === '0') {
          next = next.slice(0, -1)
        }
      }

      next = next + value
      setResult(formatExpression(next))
      return next
    })
  }

  const displayExpression = formatExpression(expression)

  return (
    <div className="app">
      <div className="calculator" role="application" aria-label="Calculator">
        <div className="calc-top">
          <div className="brand">Calculator</div>
          <div className="status-bar" aria-hidden="true">
            <span className="dot" />
            <span className="dot" />
            <span className="dot" />
          </div>
        </div>

        <div className="display">
          <div className="expression" aria-label="Expression">
            {displayExpression || '\u00A0'}
          </div>
          <div className="result" aria-label="Result">
            {result}
          </div>
        </div>

        <div className="buttons">
          {buttons.map((btn) => (
            <button
              key={btn.label}
              type="button"
              className={[
                'btn',
                btn.type,
                btn.wide ? 'wide' : '',
                btn.value === '=' ? 'equals-btn' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => handlePress(btn.value)}
              aria-label={btn.label === 'DEL' ? 'Delete' : btn.label}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="home-indicator" aria-hidden="true" />
      </div>
    </div>
  )
}