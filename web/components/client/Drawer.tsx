'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'

export function Drawer({ title, onClose, children, footer }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const [out, setOut] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // Avval pastga tushish harakati, keyin yopiladi.
  const close = useCallback(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onClose()
    setOut(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(onClose, 190)
  }, [onClose])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [close])
  if (typeof document === 'undefined') return null
  return createPortal(
    <>
      <div className={`drawer-bg${out ? ' out' : ''}`} onClick={close} />
      <div className={`drawer${out ? ' out' : ''}`} role="dialog" aria-modal="true">
        <div className="grip only-m" />
        <div className="dh">
          <h3>{title}</h3>
          <button type="button" className="cbtn white round" style={{ width: 40, height: 40, boxShadow: 'none', background: 'var(--grey)' }} onClick={close} aria-label="Yopish">
            <Icon name="x" />
          </button>
        </div>
        <div className="db">{children}</div>
        {footer && <div className="df">{footer}</div>}
      </div>
    </>,
    document.body,
  )
}
