'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

declare global { interface Window { chNavDepth?: number } }

export const toast = (text: string) => window.dispatchEvent(new CustomEvent('ch-toast', { detail: text }));

export function Toaster() {
  const [text, setText] = useState('');
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => {
      setText(String((e as CustomEvent).detail || ''));
      clearTimeout(timer);
      timer = setTimeout(() => setText(''), 2600);
    };
    window.addEventListener('ch-toast', show);
    return () => { window.removeEventListener('ch-toast', show); clearTimeout(timer); };
  }, []);
  return text ? <div className="toast" role="status" aria-live="polite">{text}</div> : null;
}

/** "Orqaga" tugmasi saytdan chiqib ketmasligi uchun ichki o'tishlarni sanaydi. */
export function NavTracker() {
  const path = usePathname();
  useEffect(() => { window.chNavDepth = (window.chNavDepth ?? 0) + 1; }, [path]);
  return null;
}
