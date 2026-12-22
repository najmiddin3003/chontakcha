'use client'
import { useEffect, useState } from 'react'

export function toast(message: string) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('ch-toast', { detail: message }))
}

export function Toaster() {
  const [msg, setMsg] = useState<{ text: string; n: number } | null>(null)
  const [out, setOut] = useState(false)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    let n = 0
    const on = (e: Event) => {
      setMsg({ text: String((e as CustomEvent).detail || ''), n: ++n })
      setOut(false)
      if (t) clearTimeout(t)
      t = setTimeout(() => {
        setOut(true)
        t = setTimeout(() => setMsg(null), 200)
      }, 2600)
    }
    window.addEventListener('ch-toast', on)
    return () => {
      window.removeEventListener('ch-toast', on)
      if (t) clearTimeout(t)
    }
  }, [])
  if (!msg) return null
  return (
    <div key={msg.n} className={`toast${out ? ' out' : ''}`} role="status" aria-live="polite">
      {msg.text}
    </div>
  )
}
