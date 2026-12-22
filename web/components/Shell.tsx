import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { CATEGORIES } from '@/lib/categories';
import { getViewer } from '@/lib/viewer';
import { AreaPicker } from './Area';
import { BackButton } from './Buttons';
import { Icon, type IconName } from './Icon';

type Tab = 'home' | 'map' | 'chat' | 'me';
type Props = {
  children: ReactNode;
  /** Telefondagi yuqori qator; berilmasa "Orqaga" tugmasi turadi. */
  top?: ReactNode; tab?: Tab; nav?: boolean; cats?: boolean; footer?: boolean; sheet?: string; app?: string; q?: string; bar?: ReactNode;
};

export const Shell = async ({ children, top, tab, nav = true, cats = true, footer = true, sheet = '', app = '', q, bar }: Props) => {
  const { user, area, me } = await getViewer();
  const round = (href: string, icon: IconName, label: string) => <Link className="cbtn" aria-label={label} title={label} href={href}><Icon name={icon} /></Link>;
  return (
    <div className={`app ${app}`.trim()}>
      <header className="dhead"><div className="in">
        <Link className="dlogo" aria-label="Cho‘ntakcha — bosh sahifa" href="/"><img src="/brand/logo_word.webp" alt="Cho‘ntakcha" width={163} height={25} /></Link>
        <AreaPicker current={area.id} label={me ? 'Joylashuvingiz' : area.label} />
        <form className="dsearch" role="search" action="/qidiruv"><Icon name="search" /><input placeholder="Telefon, pomidor, avtomoyka…" aria-label="Qidiruv" autoComplete="off" name="q" defaultValue={q} key={q} /><button type="submit">Qidirish</button></form>
        {round('/saqlanganlar', 'heart', 'Saqlanganlar')}
        {round('/xabarlar', 'chat', 'Xabarlar')}
        {round('/bildirishnomalar', 'bell', 'Bildirishnomalar')}
        <Link className="btn btn-white" href="/biznes/elon/yangi"><Icon name="plus" /> E’lon berish</Link>
        {user ? <Link className="btn btn-white" href="/profil"><Icon name="user" /> {user.name.split(' ')[0]}</Link> : <Link className="btn btn-white" href="/kirish">Kirish</Link>}
      </div></header>
      <div className="mtop only-m">{top ?? <div className="mtop-row"><BackButton /><span className="grow" /></div>}</div>
      <main className={`sheet ${sheet}`}>
        {cats && (
          <nav className="dcats" aria-label="Kategoriyalar">
            <Link className="first" href="/qidiruv"><Icon name="grid" size={18} /> Barcha kategoriyalar</Link>
            {CATEGORIES.slice(0, 10).map((c) => <Link key={c.id} href={`/qidiruv?k=${c.id}`}>{c.name}</Link>)}
            <span className="sp" />
            <Link className="mapl" href="/xarita"><Icon name="map" size={18} /> Xaritada ko‘rish</Link>
          </nav>
        )}
        {children}
        {footer && <Footer />}
      </main>
      {bar}
      {nav && <BottomNav tab={tab} />}
    </div>
  );
};

function BottomNav({ tab }: { tab?: Tab }) {
  const item = (id: Tab, href: string, icon: IconName, label: string) => (
    <Link className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} href={href}><Icon name={icon} size={22} /><span>{label}</span></Link>
  );
  return (
    <nav className="bnav" aria-label="Asosiy menyu">
      {item('home', '/', 'home', 'Asosiy')}
      {item('map', '/xarita', 'map', 'Xarita')}
      <Link aria-label="E’lon berish" href="/biznes/elon/yangi"><span className="plus"><Icon name="plus" size={22} /></span><span>E’lon</span></Link>
      {item('chat', '/xabarlar', 'chat', 'Xabarlar')}
      {item('me', '/profil', 'user', 'Profil')}
    </nav>
  );
}

const Footer = () => (
  <footer className="dfoot">
    <div>
      <img src="/brand/logo_word.webp" alt="Cho‘ntakcha" width={150} height={23} style={{ height: 23, width: 'auto' }} />
      <p className="mt12" style={{ maxWidth: 360 }}>Chortoq va Namangan bo‘ylab yaqin do‘konlar narxlarini bir joyda solishtiring. Har doim cho‘ntagingizda foyda.</p>
    </div>
    <div><b>Xaridorlar</b><Link href="/qidiruv">Qidiruv</Link><Link href="/xarita">Xarita</Link><Link href="/saqlanganlar">Saqlanganlar</Link></div>
    <div><b>Sotuvchilar</b><Link href="/biznes/elon/yangi">E’lon berish</Link><Link href="/biznes/obuna">Obuna narxi</Link><Link href="/biznes">Biznes paneli</Link></div>
    <div><b>Yordam</b><Link href="/yordam">Savol-javob</Link><Link href="/maxfiylik">Maxfiylik</Link><Link href="/shartlar">Foydalanish shartlari</Link></div>
  </footer>
);

export const Crumbs = ({ items, last }: { items: [string, string][]; last: string }) => (
  <nav className="crumbs" aria-label="Yo‘l">
    {items.map(([name, href], i) => <span key={href} style={{ display: 'contents' }}>{i > 0 && <span>/</span>}<Link href={href}>{name}</Link></span>)}
    <span style={{ display: 'contents' }}><span>/</span><b>{last}</b></span>
  </nav>
);

export const SectionHead = ({ title, sub, href }: { title: string; sub?: string; href?: string }) => (
  <div className="sec-h"><div><h2>{title}</h2>{sub && <div className="sub">{sub}</div>}</div>{href && <Link className="more" href={href}>Barchasi <Icon name="chev" size={16} /></Link>}</div>
);

export const Empty = ({ icon, title, text, children, style }: { icon: IconName; title: string; text: string; children?: ReactNode; style?: CSSProperties }) => (
  <div className="empty" style={style}><div className="itile"><Icon name={icon} /></div><h3>{title}</h3><p>{text}</p>{children}</div>
);
