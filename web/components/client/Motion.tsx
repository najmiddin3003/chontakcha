'use client'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'

/** Bosilgan kartochkadagi rasmga `hero-photo` nomini beradi — brauzer uni e’lon sahifasidagi katta rasmga ulaydi. */
function markHero(a: HTMLAnchorElement) {
  // Bitta nom faqat bitta elementda bo‘lishi mumkin, aks holda o‘tish butunlay bekor bo‘ladi.
  document.querySelectorAll<HTMLElement>('.gallery, [data-hero]').forEach((el) => {
    el.style.viewTransitionName = 'none'
    delete el.dataset.hero
  })
  if (!a.pathname.startsWith('/e/')) return
  const ph = a.closest('.pc, .rc, .map-card')?.querySelector<HTMLElement>('.ph')
  if (!ph) return
  ph.dataset.hero = ''
  ph.style.viewTransitionName = 'hero-photo'
}

function Progress() {
  const key = usePathname() + '?' + useSearchParams()
  const [state, setState] = useState<'' | 'on' | 'on end'>('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    const begin = () => {
      clearTimeout(timer.current)
      // Tez ochilgan sahifada chiziq miltillamasin.
      timer.current = setTimeout(() => {
        setState('on')
        timer.current = setTimeout(() => setState(''), 12000)
      }, 120)
    }
    const click = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest?.('a')
      if (!a || a.target === '_blank' || a.hasAttribute('download') || a.origin !== location.origin) return
      if (a.pathname + a.search === location.pathname + location.search) return
      markHero(a)
      begin()
    }
    const submit = (e: SubmitEvent) => {
      const f = e.target as HTMLFormElement
      if (f.getAttribute('role') === 'search') begin()
    }
    document.addEventListener('click', click, true)
    document.addEventListener('submit', submit, true)
    return () => {
      document.removeEventListener('click', click, true)
      document.removeEventListener('submit', submit, true)
      clearTimeout(timer.current)
    }
  }, [])

  // Yangi sahifa keldi: chiziqni oxirigacha yetkazib, yashiramiz.
  useEffect(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setState((s) => (s ? 'on end' : ''))
      timer.current = setTimeout(() => setState(''), 220)
    }, 0)
  }, [key])

  return (
    <div className={`navbar-load ${state}`} aria-hidden>
      <i />
    </div>
  )
}

export function Motion() {
  return (
    <Suspense>
      <Progress />
    </Suspense>
  )
}
