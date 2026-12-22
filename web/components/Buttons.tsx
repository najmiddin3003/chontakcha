'use client';

import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useState, useTransition } from 'react';
import { reportListing, toggleFavorite, toggleFollow } from '@/lib/actions';
import { REPORT_REASONS } from '@/lib/constants';
import { Drawer } from './Drawer';
import { Icon, type IconName } from './Icon';
import { toast } from './Toaster';

type EventName = 'call' | 'route' | 'share';
const track = (event: EventName, businessId: string) => navigator.sendBeacon('/api/events', JSON.stringify({ event, businessId }));

export function BackButton({ fallback = '/', icon = 'back' }: { fallback?: string; icon?: IconName }) {
  const router = useRouter();
  return <button type="button" className="cbtn white round" aria-label="Orqaga" onClick={() => ((window.chNavDepth ?? 0) > 1 ? router.back() : router.push(fallback))}><Icon name={icon} size={22} /></button>;
}

/** Bosilganda darhol o'zgaradi, server rad etsa qaytadi; kirmagan odamni kirishga yuboradi. */
function useToggle(initial: boolean, authed: boolean, save: (on: boolean) => ReturnType<typeof toggleFavorite>, done: (on: boolean) => string) {
  const [on, setOn] = useState(initial);
  const [, start] = useTransition();
  const router = useRouter();
  const path = usePathname();
  const toggle = () => {
    if (!authed) return router.push(`/kirish?next=${encodeURIComponent(path)}`);
    const next = !on;
    setOn(next);
    start(async () => {
      const r = await save(next).catch(() => ({ ok: false as const, error: 'Internet aloqasini tekshiring' }));
      if (!r.ok) { setOn(!next); toast(r.error); } else if (done(next)) toast(done(next));
    });
  };
  return [on, toggle] as const;
}

export function FavButton({ id, on: initial, authed, large }: { id: string; on: boolean; authed: boolean; large?: boolean }) {
  const [on, toggle] = useToggle(initial, authed, (v) => toggleFavorite(id, v), (v) => (v ? 'Saqlanganlarga qo‘shildi' : ''));
  return (
    <button type="button" className={`favbtn${on ? ' on' : ''}${large ? ' lg' : ''}`} aria-label={on ? 'Saqlanganlardan olib tashlash' : 'Saqlash'} aria-pressed={on}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(); }}><Icon name="heart" /></button>
  );
}

export function FollowButton({ id, on: initial, authed }: { id: string; on: boolean; authed: boolean }) {
  const [on, toggle] = useToggle(initial, authed, (v) => toggleFollow(id, v), (v) => (v ? 'Do‘kon kuzatuvga qo‘shildi' : 'Kuzatish to‘xtatildi'));
  return <button type="button" className={on ? '' : 'on'} onClick={toggle} aria-pressed={on}><Icon name={on ? 'check' : 'plus'} size={22} />{on ? 'Kuzatyapsiz' : 'Kuzatish'}</button>;
}

export function ShareButton({ title, businessId }: { title: string; businessId: string }) {
  return (
    <button type="button" className="cbtn white round" aria-label="Ulashish" onClick={async () => {
      track('share', businessId);
      const url = location.href;
      if (navigator.share) return void navigator.share({ title, url }).catch(() => {});
      try { await navigator.clipboard.writeText(url); toast('Havola nusxalandi'); } catch { toast('Havolani nusxalab bo‘lmadi'); }
    }}><Icon name="share" size={22} /></button>
  );
}

/** Hozircha ishlamaydigan amal: bosilganda sababini aytadi. */
export const OffButton = ({ icon, size, dim = true, className, reason, children }: { icon: IconName; size?: number; dim?: boolean; className?: string; reason: string; children: ReactNode }) => (
  <button type="button" className={className} style={dim ? { opacity: 0.6 } : undefined} onClick={() => toast(reason)}><Icon name={icon} size={size} /> {children}</button>
);

export const TrackLink = ({ event, businessId, href, className, children }: { event: EventName; businessId: string; href: string; className?: string; children: ReactNode }) => (
  <a href={href} className={className} onClick={() => track(event, businessId)} {...(event === 'route' && { target: '_blank', rel: 'noreferrer' })}>{children}</a>
);

export function ReportButton({ listingId, authed }: { listingId: string; authed: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [text, setText] = useState('');
  const [busy, start] = useTransition();
  const router = useRouter();
  return (
    <>
      <button type="button" className="linkbtn" style={{ color: 'var(--muted)' }} onClick={() => (authed ? setOpen(true) : router.push(`/kirish?next=${encodeURIComponent(`/e/${listingId}`)}`))}><Icon name="flag" size={16} /> Shikoyat qilish</button>
      {open && (
        <Drawer title="E’lon haqida xabar berish" onClose={() => setOpen(false)} footer={
          <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={() => start(async () => {
            const r = await reportListing(listingId, reason, text);
            setOpen(false);
            toast(r.ok ? 'Rahmat! Ma’muriyat tekshiradi.' : r.error);
          })}>Yuborish</button>}>
          <div className="list">
            {REPORT_REASONS.map((x) => (
              <label key={x} className="row" style={{ cursor: 'pointer' }}>
                <input type="radio" name="reason" checked={reason === x} onChange={() => setReason(x)} style={{ width: 20, height: 20, accentColor: 'var(--mid)' }} />
                <span className="grow t">{x}</span>
              </label>
            ))}
          </div>
          <label className="label" htmlFor="report-text">Izoh <span className="opt">· ixtiyoriy</span></label>
          <textarea id="report-text" className="textarea" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="Nima noto‘g‘ri ekanini yozing" />
        </Drawer>
      )}
    </>
  );
}
