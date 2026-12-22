'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { startTelegramLogin } from '@/lib/actions';
import { Icon } from './Icon';

const REFRESH_MS = 600_000;
const POLL_MS = 2000;

export function TelegramLogin({ next }: { next: string }) {
  const [links, setLinks] = useState<{ link: string; app: string } | null>(null);
  const [error, setError] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [mobile, setMobile] = useState(false);
  const router = useRouter();

  const prepare = useCallback(async () => {
    const r = await startTelegramLogin(next).catch(() => ({ ok: false as const, error: 'Internet aloqasini tekshirib, sahifani yangilang.' }));
    if (r.ok) setLinks({ link: r.link, app: r.app }); else setError(r.error);
  }, [next]);

  useEffect(() => {
    setMobile(/Android|iPhone|iPad|iPod|Telegram/i.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches);
    prepare();
  }, [prepare]);

  // Havola eskirmasin. Kutish boshlangach yangilanmaydi, aks holda Telegram'dagi tasdiq yo'qoladi.
  useEffect(() => {
    if (waiting) return;
    const t = setInterval(prepare, REFRESH_MS);
    return () => clearInterval(t);
  }, [waiting, prepare]);

  useEffect(() => {
    if (!waiting) return;
    let done = false, busy = false;
    const check = async () => {
      if (busy || done) return;
      busy = true;
      try {
        const r = await (await fetch('/api/auth/telegram/status', { cache: 'no-store' })).json();
        if (done) return;
        if (r.status === 'ok') { done = true; router.replace(r.next); router.refresh(); }
        else if (r.status !== 'pending') { setWaiting(false); setError('Kutish vaqti tugadi. Qaytadan bosing.'); prepare(); }
      } catch { /* aloqa uzilsa keyingi so'rovda davom etadi */ } finally { busy = false; }
    };
    const timer = setInterval(check, POLL_MS);
    const back = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', back);
    return () => { done = true; clearInterval(timer); document.removeEventListener('visibilitychange', back); };
  }, [waiting, router, prepare]);

  if (!links) return (
    <div>
      <button type="button" className="btn tg-btn btn-block" disabled style={{ height: 54 }}>{error ? <Icon name="alert" /> : <span className="spinner white" />} Telegram orqali kirish</button>
      {error && <p className="err">{error}</p>}
    </div>
  );
  return (
    <div>
      {waiting && <div className="flex center gap12 mb16"><span className="spinner" /><div><b>Telegram’da tasdiqlashni kutyapmiz…</b><div className="small muted">Botda “Start” va “Raqamni yuborish”ni bosing, keyin shu sahifaga qayting.</div></div></div>}
      <a href={mobile ? links.app : links.link} {...(!mobile && { target: '_blank', rel: 'noopener noreferrer' })} className="btn tg-btn btn-block" style={{ height: 54 }} onClick={() => { setError(''); setWaiting(true); }}><Icon name="send" /> {waiting ? 'Telegram’ni qayta ochish' : 'Telegram orqali kirish'}</a>
      {waiting && <p className="small muted tc mt10">Telegram ochilmadimi? <a href={links.link} target="_blank" rel="noopener noreferrer" className="link">t.me orqali ochish</a></p>}
      {error && <p className="err">{error}</p>}
    </div>
  );
}
