'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CATEGORIES } from '@/lib/categories';
import type { Search, Sort } from '@/lib/data';
import { money } from '@/lib/format';
import { searchUrl } from '@/lib/search-url';
import { BackButton } from './Buttons';
import { Drawer } from './Drawer';
import { Icon } from './Icon';

const SORTS: [Sort, string][] = [['foydali', 'Eng foydali'], ['arzon', 'Eng arzon'], ['yaqin', 'Eng yaqin'], ['yangi', 'Eng yangi'], ['reyting', 'Reyting']];
const KMS: [number, string][] = [[1, '1 km'], [3, '3 km'], [5, '5 km'], [10, '10 km'], [0, 'Barcha']];
const STARS: [number, string][] = [[0, 'Istalgan'], [4, '★ 4+'], [4.5, '★ 4,5+']];
const SWITCHES = [['ochiq', 'Hozir ochiq', 'Faqat hozir ishlayotgan do‘konlar'], ['mavjud', 'Faqat mavjud', 'Tugagan mahsulotlarni yashirish'], ['yetkazish', 'Yetkazib berish bor', 'Do‘kon o‘zi olib keladi']] as const;

function Fields({ s, set }: { s: Search; set: (p: Partial<Search>) => void }) {
  const chips = <K extends 'saralash' | 'km' | 'reyting'>(key: K, options: [Search[K], string][]) => (
    <div className="chips wrap">{options.map(([v, label]) => <button key={label} type="button" className={`chip sm${s[key] === v ? ' on' : ''}`} onClick={() => set({ [key]: v } as Partial<Search>)}>{label}</button>)}</div>
  );
  const price = (key: 'min' | 'max', label: string) => (
    <input className="input" inputMode="numeric" placeholder={label} aria-label={`${label} narx`} value={s[key] ? money(s[key]) : ''} onChange={(e) => set({ [key]: Number(e.target.value.replace(/\D/g, '').slice(0, 12)) })} />
  );
  return (
    <div className="filters">
      <div className="grp"><h4>Saralash</h4>{chips('saralash', SORTS)}</div>
      <div className="grp"><h4>Kategoriya</h4>
        <select className="select" aria-label="Kategoriya" value={s.k} onChange={(e) => set({ k: e.target.value })}>
          <option value="">Barcha kategoriyalar</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="grp"><h4>Narx, so‘m</h4><div className="field-row">{price('min', 'Eng kam')}{price('max', 'Eng ko‘p')}</div></div>
      <div className="grp"><h4>Masofa</h4>{chips('km', KMS)}</div>
      <div className="grp"><h4>Reyting</h4>{chips('reyting', STARS)}</div>
      <div className="grp">{SWITCHES.map(([key, title, sub]) => (
        <label key={key} className="trow" style={{ cursor: 'pointer' }}>
          <span><b style={{ display: 'block' }}>{title}</b><span className="s">{sub}</span></span>
          <span className="switch"><input type="checkbox" checked={s[key]} onChange={(e) => set({ [key]: e.target.checked })} /><span /></span>
        </label>
      ))}</div>
    </div>
  );
}

const CLEAR: Partial<Search> = { k: '', saralash: 'foydali', min: 0, max: 0, km: 0, reyting: 0, ochiq: false, mavjud: false, yetkazish: false, n: 24 };

export function FilterSidebar({ s }: { s: Search }) {
  const router = useRouter();
  const [st, setSt] = useState(s);
  const [dirty, setDirty] = useState(false);
  const go = (next: Search) => router.replace(searchUrl(next, { n: 24 }), { scroll: false });
  return (
    <div className="card">
      <div className="card-h"><h3>Filtrlar</h3><button type="button" className="linkbtn" onClick={() => { setSt({ ...st, ...CLEAR }); setDirty(false); go({ ...st, ...CLEAR }); }}>Tozalash</button></div>
      <Fields s={st} set={(p) => {
        const next = { ...st, ...p };
        setSt(next);
        if ('min' in p || 'max' in p) setDirty(true); else { setDirty(false); go(next); }
      }} />
      {dirty && <button type="button" className="btn btn-primary btn-block btn-sm mt8" onClick={() => { setDirty(false); go(st); }}>Narxni qo‘llash</button>}
    </div>
  );
}

export function SearchTop({ s }: { s: Search }) {
  const router = useRouter();
  const [q, setQ] = useState(s.q);
  const [st, setSt] = useState<Search | null>(null);
  const active = [s.k, s.km, s.min, s.max, s.reyting, s.ochiq, s.mavjud, s.yetkazish, s.saralash !== 'foydali'].filter(Boolean).length;
  return (
    <div className="mtop-row">
      <BackButton />
      <form className="msearch grow" style={{ marginTop: 0, height: 48, borderRadius: 14 }} role="search" onSubmit={(e) => { e.preventDefault(); router.push(searchUrl(s, { q: q.trim(), n: 24 })); }}>
        <Icon name="search" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nima qidiryapsiz?" aria-label="Qidiruv" enterKeyHint="search" autoComplete="off" />
        {q && <button type="button" className="clear" aria-label="Tozalash" onClick={() => { setQ(''); router.push(searchUrl(s, { q: '', n: 24 })); }}><Icon name="x" size={18} /></button>}
      </form>
      <button type="button" className="cbtn white" style={{ position: 'relative' }} onClick={() => setSt(s)} aria-label="Filtr">
        <Icon name="sliders" size={22} />{active > 0 && <span className="badge-n" style={{ position: 'absolute', top: -5, right: -5, background: 'var(--link)' }}>{active}</span>}
      </button>
      {st && (
        <Drawer title="Filtr" onClose={() => setSt(null)} footer={<>
          <button type="button" className="btn btn-outline" onClick={() => { setSt(null); router.push(searchUrl(s, CLEAR)); }}>Tozalash</button>
          <button type="button" className="btn btn-primary" style={{ flex: 2 }} onClick={() => { setSt(null); router.push(searchUrl(st, { n: 24 })); }}>Natijalarni ko‘rsatish</button>
        </>}><Fields s={st} set={(p) => setSt({ ...st, ...p })} /></Drawer>
      )}
    </div>
  );
}
