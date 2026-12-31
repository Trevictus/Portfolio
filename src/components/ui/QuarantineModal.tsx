import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

const acknowledgementKey = 'portfolio_quarantine_ack'
const closeTransitionMs = 240

export function QuarantineModal() {
  const [isOpen, setIsOpen] = useState(
    () => typeof window !== 'undefined' && window.sessionStorage.getItem(acknowledgementKey) !== 'true',
  )
  const [isRendered, setIsRendered] = useState(isOpen)
  const [storageError, setStorageError] = useState(false)
  const confirmButtonRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const acknowledge = useCallback(() => {
    try {
      window.sessionStorage.setItem(acknowledgementKey, 'true')
      setStorageError(false)
      setIsOpen(false)
    } catch (error) {
      console.error('No se pudo guardar el reconocimiento del aviso de cuarentena.', error)
      setStorageError(true)
    }
  }, [])

  useEffect(() => {
    if (!isOpen) {
      if (!isRendered) return
      const timeout = window.setTimeout(() => setIsRendered(false), closeTransitionMs)
      return () => window.clearTimeout(timeout)
    }

    const activeElement = document.activeElement
    previousFocusRef.current = activeElement instanceof HTMLElement ? activeElement : null
    confirmButtonRef.current?.focus()

    return () => {
      const previousFocus = previousFocusRef.current
      if (previousFocus && previousFocus !== document.body && previousFocus.isConnected) {
        previousFocus.focus()
      }
    }
  }, [isOpen, isRendered])

  useEffect(() => {
    if (!isOpen) return

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      acknowledge()
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [acknowledge, isOpen])

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') return
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (!first || !last) return

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  if (!isRendered) return null

  return (
    <div
      className={`quarantine-backdrop${isOpen ? ' is-open' : ''}`}
      role="presentation"
      aria-hidden={!isOpen}
      inert={!isOpen}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <section
        className="quarantine-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quarantine-title"
        onKeyDown={handleDialogKeyDown}
      >
        <header className="quarantine-header">
          <svg className="quarantine-signal" viewBox="0 0 56 56" fill="none" aria-hidden="true">
            <path d="M28 3.5 49 15.6v24.8L28 52.5 7 40.4V15.6L28 3.5Z" stroke="currentColor" strokeWidth="1.2" />
            <path d="M28 10.5 43 19.2v17.6L28 45.5 13 36.8V19.2l15-8.7Z" stroke="currentColor" strokeOpacity=".55" />
            <path d="M12 28h8l3-7 5 15 4-10 3 2h9" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="28" cy="28" r="2.2" fill="currentColor" />
            <path d="M28 3.5v7M49 15.6l-6 3.6M49 40.4l-6-3.6M28 52.5v-7M7 40.4l6-3.6M7 15.6l6 3.6" stroke="currentColor" strokeWidth=".8" />
          </svg>
          <p className="quarantine-code">
            CONTAINMENT-PROTOCOL // BIO-SECTOR 00 · STATUS: WIP
          </p>
        </header>

        <h1 className="quarantine-title" id="quarantine-title">
          ZONA EN CUARENTENA // EN CONSTRUCCIÓN
        </h1>
        <p className="quarantine-copy">
          Este entorno interactivo está en fase de calibración y desarrollo activo. Los especímenes
          principales y módulos base ya se pueden explorar; algunos sistemas, datos y detalles
          visuales siguen ampliándose.
        </p>

        <div className="quarantine-status" aria-label="Estado de los sistemas">
          <div className="quarantine-status__module">
            <span className="quarantine-status__label">ENTORNO 3D</span>
            <span className="quarantine-status__value">OPERATIVO</span>
          </div>
          <div className="quarantine-status__module">
            <span className="quarantine-status__label">ARCHIVO 2D</span>
            <span className="quarantine-status__value">OPERATIVO</span>
          </div>
          <div className="quarantine-status__module">
            <span className="quarantine-status__label">CALIBRACIÓN</span>
            <span className="quarantine-status__value is-calibrating">EN CURSO</span>
          </div>
        </div>

        {storageError && (
          <p className="quarantine-error" role="alert">
            ERROR DE REGISTRO // No se pudo guardar el reconocimiento. Comprueba el almacenamiento
            de sesión e inténtalo de nuevo.
          </p>
        )}

        <button
          ref={confirmButtonRef}
          className="quarantine-confirm"
          type="button"
          onClick={acknowledge}
        >
          [ RECONOCER Y ACCEDER AL RECINTO // ENTER ]
        </button>
      </section>
    </div>
  )
}
