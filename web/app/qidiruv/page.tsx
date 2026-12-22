import type { Metadata } from 'next';
import Link from 'next/link';
import { OfferCard, OfferRow, Photo, PlaceCard } from '@/components/Cards';
import { FilterSidebar, SearchTop } from '@/components/Filters';
import { Icon } from '@/components/Icon';
import { ResultsMap } from '@/components/Maps';
import { Crumbs, Empty, Shell } from '@/components/Shell';
import { CATEGORIES, categoryName } from '@/lib/categories';
import { type Offer, SORTS, comparison, favoriteIds, parseSearch, search } from '@/lib/data';
import { distance, money } from '@/lib/format';
import { toMapItems } from '@/lib/map-items';
import { searchUrl } from '@/lib/search-url';
import { getViewer } from '@/lib/viewer';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const heading = (s: { q: string; k: string; tur: string }) =>
  s.q ? `“${s.q}”` : CATEGORIES.some((c) => c.id === s.k) ? categoryName(s.k) : s.tur === 'biznes' ? 'Bizneslar' : 'Barcha e’lonlar';

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const s = parseSearch(await searchParams);
  return { title: s.q ? `${heading(s)} — qidiruv` : s.k ? heading(s) : 'Qidiruv', robots: s.q ? { index: false } : undefined };
}

const TABS = [['', 'Hammasi'], ['mahsulot', 'Mahsulot'], ['xizmat', 'Xizmat'], ['biznes', 'Biznes']] as const;

export default async function SearchPage({ searchParams }: Props) {
  const s = parseSearch(await searchParams);
  const v = await getViewer();
  const [r, ids] = await Promise.all([search(v.point, s), favoriteIds(v.user?.id)]);
  const saved = { ids, authed: !!v.user };
  const total = r.offers.length + r.places.length;
  const title = heading(s);

  if (s.view === 'xarita' && s.tur !== 'biznes') return (
    <Shell app="map-page" sheet="mapmode" cats={false} footer={false} tab="map" top={<SearchTop s={s} key={searchUrl(s)} />} q={s.q}>
      <div className="only-d mb16"><h1 style={{ fontSize: 26 }}>{title} — xaritada</h1><p className="muted mt4">Belgidagi narx — shu do‘kondagi eng arzon e’lon. Yashil — shu mahsulotning eng arzon narxi.</p></div>
      <ResultsMap items={toMapItems(r.offers)} center={v.point} me={v.me} listHref={searchUrl(s, { view: '' })} />
    </Shell>
  );

  const cmp = s.q && s.tur !== 'biznes' ? comparison(r.offers) : null;
  return (
    <Shell tab="home" top={<SearchTop s={s} key={searchUrl(s)} />} q={s.q}
      bar={r.offers.length > 0 && <div className="float-map"><Link className="btn btn-primary" href={searchUrl(s, { view: 'xarita', n: 24 })}><Icon name="map" /> Xaritada ko‘rish</Link></div>}>
      <Crumbs items={[['Bosh sahifa', '/']]} last="Qidiruv" />
      <div className="only-d flex between center mb16 gap16">
        <h1 style={{ fontSize: 28 }}>{title} — {total} ta natija</h1>
        {s.tur !== 'biznes' && <Link className="btn btn-outline btn-sm" href={searchUrl(s, { view: 'xarita', n: 24 })}><Icon name="map" size={18} /> Xaritada ko‘rish</Link>}
      </div>
      <div className="split">
        <aside className="only-d sticky"><FilterSidebar s={s} key={searchUrl(s)} /></aside>
        <div>
          <div className="tabs" role="tablist">{TABS.map(([id, label]) => <Link key={id} className={s.tur === id ? 'on' : ''} href={searchUrl(s, { tur: id, n: 24 })}>{label}</Link>)}</div>
          {s.k && (
            <div className="chips mb12 only-m">
              <Link className="chip soft sm" href={searchUrl(s, { k: '' })}>{categoryName(s.k)} <Icon name="x" size={16} /></Link>
              <Link className="chip sm" style={{ border: 0, background: 'transparent', color: 'var(--muted)' }} href={searchUrl({ q: s.q, tur: s.tur })}>Tozalash</Link>
            </div>
          )}
          <div className="results-meta"><b>{total} ta natija</b>{s.tur !== 'biznes' && ` · ${SORTS[s.saralash]} bo‘yicha`}</div>
          {cmp && <Compare items={cmp} />}
          {total === 0 && <Empty icon="searchx" title="Hech narsa topilmadi" text={s.q ? 'So‘zni boshqacha yozib yoki filtrlarni o‘zgartirib ko‘ring.' : 'Filtrlarni o‘zgartirib ko‘ring.'}><Link className="btn btn-soft" href="/qidiruv">Filtrlarni tozalash</Link></Empty>}
          {r.places.length > 0 && <div className="gridauto">{r.places.slice(0, s.n).map((b) => <PlaceCard key={b.id} b={b} />)}</div>}
          {r.offers.length > 0 && <>
            <div className="only-m">{r.offers.slice(0, s.n).map((o) => <OfferRow key={o.id} o={o} saved={saved} />)}</div>
            <div className="pgrid four only-d">{r.offers.slice(0, s.n).map((o) => <OfferCard key={o.id} o={o} saved={saved} />)}</div>
          </>}
          {total > s.n && <Link className="btn btn-soft btn-block mt16" scroll={false} href={searchUrl(s, { n: s.n + 24 })}>Yana ko‘rsatish</Link>}
        </div>
      </div>
    </Shell>
  );
}

function Compare({ items }: { items: Offer[] }) {
  const [low, high] = [items[0], items[items.length - 1]];
  const span = high.price - low.price;
  return (
    <div className="cmp">
      <div className="top">
        <span className="thumb"><Photo src={low.images[0]} /></span>
        <div className="grow">
          <div className="eyebrow green" style={{ color: 'var(--green)' }}>Narxlar solishtirildi</div>
          <div className="b" style={{ fontSize: 16 }}>{low.title}</div>
          <div className="small muted">{items.length} ta do‘konda{span > 0 && ` · farq ${money(span)} so‘m`}</div>
        </div>
      </div>
      <div className="line">{items.map((o) => <i key={o.id} className={o === low ? 'min' : ''} style={{ left: `${span ? ((o.price - low.price) / span) * 100 : 0}%` }} title={`${o.biz.name}: ${money(o.price)}, ${distance(o.km)}`} />)}</div>
      <div className="ends"><span className="green">{money(low.price)} · <span style={{ color: 'var(--ink2)' }}>{low.biz.name}</span></span><span>{money(high.price)} · <span className="muted">{high.biz.name}</span></span></div>
      <Link className="btn btn-soft btn-block btn-sm mt12" href={`/e/${low.id}`}>Narxlarni solishtirish <Icon name="chev" size={16} /></Link>
    </div>
  );
}
