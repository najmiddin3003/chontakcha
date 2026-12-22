'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AREAS, distanceKm } from '@/lib/areas';
import { Drawer } from './Drawer';
import { Icon } from './Icon';
import { toast } from './Toaster';

const YEAR = 31_536_000;
const setCookie = (name: string, value: string, maxAge: number) => { document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; samesite=lax`; };

function chooseArea(id: string) {
  setCookie('ch_area', id, YEAR);
  setCookie('ch_loc', '', 0);
}

/** Joylashuvni aniqlab, cookie'ga yozadi. Topilgan hududni yoki null qaytaradi. */
function locate(): Promise<string | null> {
  return new Promise((done) => {
    if (!('geolocation' in navigator)) { toast('Qurilmangiz joylashuvni aniqlay olmaydi'); return done(null); }
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const me = { lat: coords.latitude, lng: coords.longitude };
      const area = [...AREAS].sort((a, b) => distanceKm(me, a) - distanceKm(me, b))[0];
      setCookie('ch_area', area.id, YEAR);
      if (distanceKm(me, area) > 80) toast('Siz xizmat hududidan uzoqdasiz — hudud markazidan hisoblaymiz');
      else setCookie('ch_loc', `${me.lat.toFixed(5)},${me.lng.toFixed(5)}`, YEAR / 12);
      done(area.id);
    }, () => { toast('Joylashuvga ruxsat berilmadi'); done(null); }, { enableHighAccuracy: true, timeout: 12_000, maximumAge: 300_000 });
  });
}

export function AreaPicker({ current, label, grow }: { current: string; label: string; grow?: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <>
      <button type="button" className="area-pill" style={grow ? { flex: 1 } : undefined} onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Icon name="pin" /><span>{label}</span><Icon name="chevd" size={18} />
      </button>
      {open && (
        <Drawer title="Hududni tanlang" onClose={() => setOpen(false)}>
          <div className="list">
            {AREAS.map((a) => (
              <button key={a.id} type="button" className="row" onClick={() => { chooseArea(a.id); setOpen(false); router.refresh(); }}>
                <span className="itile"><Icon name="pin" /></span>
                <span className="grow"><span className="t" style={{ display: 'block' }}>{a.label}</span></span>
                {a.id === current && <Icon name="check" className="green" />}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-soft btn-block mt12" disabled={busy} onClick={async () => {
            setBusy(true);
            const found = await locate();
            setBusy(false);
            if (found) { setOpen(false); router.refresh(); toast('Masofalar joylashuvingizdan hisoblanadi'); }
          }}>{busy ? <span className="spinner" /> : <Icon name="locate" />} Joylashuvimni aniqlash</button>
          <p className="hint tc mt8">Masofalar tanlangan hudud markazidan yoki joylashuvingizdan hisoblanadi.</p>
        </Drawer>
      )}
    </>
  );
}

const TILES = [['phone', '9,39 mln'], ['tomato', '6 000'], ['sofa', '2,85 mln'], ['gamepad', '12 000'], ['washer', '3,95 mln'], ['tools', '80 000']];

/** Birinchi kirishda (telefonda) ko'rinadigan tanishtiruv. */
export function Intro() {
  const [area, setArea] = useState<string>(AREAS[0].id);
  const [busy, setBusy] = useState(false);
  const [located, setLocated] = useState(false);
  const [closed, setClosed] = useState(false);
  const router = useRouter();
  if (closed) return null;
  return (
    <div className="intro-overlay"><div className="intro">
      <div className="intro-top">
        <div className="mtop-row">
          <span className="logo-tile"><img src="/brand/logo_mark.webp" alt="" width={30} height={30} /></span>
          <img src="/brand/logo_word_white.webp" alt="Cho‘ntakcha" style={{ height: 22, width: 'auto' }} />
          <span className="grow" />
          <Link className="btn btn-sm" style={{ background: 'rgba(255,255,255,.2)', color: '#fff', border: '1px solid rgba(255,255,255,.4)' }} href="/kirish">Kirish</Link>
        </div>
        <div className="intro-grid mt16">{TILES.map(([img, price]) => <div className="t" key={img}><img src={`/sample/${img}.jpg`} alt="" /><span className="tag white">{price}</span></div>)}</div>
      </div>
      <div className="intro-body">
        <h1>Yaqin atrofdagi narxlarni bir joyda solishtiring</h1>
        <div className="mt16">
          <div className="feat"><Icon name="trend" /> Eng arzon taklifni darhol ko‘rasiz</div>
          <div className="feat"><Icon name="nav" /> Do‘kongacha masofa va yo‘l</div>
          <div className="feat"><Icon name="chat" /> Sotuvchi bilan to‘g‘ridan-to‘g‘ri chat</div>
        </div>
        <div className="eyebrow mt20">Hududingiz</div>
        <div className="chips wrap mt10">
          {AREAS.map((a) => <button key={a.id} type="button" className={`chip${a.id === area ? ' on' : ''}`} onClick={() => { setArea(a.id); setLocated(false); }}>{a.id === area && <Icon name="check" size={16} />} {a.name}</button>)}
        </div>
        <button type="button" className="linkbtn mt16" disabled={busy} onClick={async () => {
          setBusy(true);
          const found = await locate();
          setBusy(false);
          if (found) { setArea(found); setLocated(true); }
        }}>{busy ? <span className="spinner" /> : <Icon name="locate" />} Joylashuvimni aniqlash</button>
        <button type="button" className="btn btn-primary btn-block mt24" onClick={() => { if (!located) chooseArea(area); setClosed(true); router.refresh(); }}> Boshlash</button>
      </div>
    </div></div>
  );
}
