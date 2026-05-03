import React, { useState, useEffect, useRef } from 'react'
import './PinLock.css'

const PIN_KEY = 'dompetku_pin'
const PIN_SET_KEY = 'dompetku_pin_set'
const SESSION_KEY = 'dompetku_unlocked'

export function isPinSet() {
  return localStorage.getItem(PIN_SET_KEY) === 'true'
}

export function isUnlocked() {
  return sessionStorage.getItem(SESSION_KEY) === 'true'
}

export function lockApp() {
  sessionStorage.removeItem(SESSION_KEY)
}

// Mode: 'unlock' | 'setup' | 'change'
export default function PinLock({ mode = 'unlock', onSuccess, onCancel }) {
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [step, setStep] = useState('enter') // 'enter' | 'confirm'
  const [error, setError] = useState('')
  const [shake, setShake] = useState(false)
  const inputRef = useRef()

  useEffect(() => {
    inputRef.current?.focus()
  }, [step])

  const triggerShake = (msg) => {
    setError(msg)
    setShake(true)
    setTimeout(() => setShake(false), 500)
  }

  const handleDigit = (d) => {
    setError('')
    if (step === 'enter') {
      const next = pin + d
      setPin(next)
      if (next.length === 6) handleSubmitPin(next)
    } else {
      const next = confirm + d
      setConfirm(next)
      if (next.length === 6) handleConfirmPin(next)
    }
  }

  const handleDelete = () => {
    setError('')
    if (step === 'enter') setPin(p => p.slice(0, -1))
    else setConfirm(p => p.slice(0, -1))
  }

  const handleSubmitPin = (p) => {
    if (mode === 'unlock') {
      const saved = localStorage.getItem(PIN_KEY)
      if (p === saved) {
        sessionStorage.setItem(SESSION_KEY, 'true')
        onSuccess()
      } else {
        setPin('')
        triggerShake('PIN salah, coba lagi')
      }
    } else {
      // setup / change: go to confirm step
      setStep('confirm')
    }
  }

  const handleConfirmPin = (p) => {
    if (p !== pin) {
      setConfirm('')
      triggerShake('PIN tidak cocok, ulangi')
      return
    }
    localStorage.setItem(PIN_KEY, pin)
    localStorage.setItem(PIN_SET_KEY, 'true')
    sessionStorage.setItem(SESSION_KEY, 'true')
    onSuccess()
  }

  const current = step === 'enter' ? pin : confirm
  const title = mode === 'unlock'
    ? 'Masukkan PIN'
    : step === 'enter'
    ? (mode === 'change' ? 'PIN Baru' : 'Buat PIN (6 digit)')
    : 'Konfirmasi PIN'

  const subtitle = mode === 'unlock'
    ? 'DompetKu terkunci'
    : step === 'enter'
    ? 'Buat PIN 6 digit untuk keamanan'
    : 'Masukkan ulang PIN kamu'

  return (
    <div className="pin-overlay">
      <div className="pin-container">
        <div className="pin-logo">💰</div>
        <h2 className="pin-title">{title}</h2>
        <p className="pin-sub">{subtitle}</p>

        {/* Dots */}
        <div className={`pin-dots ${shake ? 'shake' : ''}`}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`pin-dot ${i < current.length ? 'filled' : ''}`} />
          ))}
        </div>

        {error && <p className="pin-error">{error}</p>}

        {/* Keypad */}
        <div className="pin-keypad">
          {[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map((k, i) => (
            k === '' ? <div key={i} /> :
            k === '⌫' ? (
              <button key={i} className="pin-key del" onClick={handleDelete}>⌫</button>
            ) : (
              <button key={i} className="pin-key" onClick={() => handleDigit(String(k))}>{k}</button>
            )
          ))}
        </div>

        {onCancel && (
          <button className="pin-cancel" onClick={onCancel}>Batal</button>
        )}
      </div>
    </div>
  )
}
