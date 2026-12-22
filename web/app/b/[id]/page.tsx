import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BackButton, FollowButton, OffButton, ShareButton, TrackLink } from '@/components/Buttons';
import { Avatar, OfferCard, Promo, ReviewButton, Reviews } from '@/components/Cards';
import { Icon, Star } from '@/components/Icon';
import { MapView } from '@/components/Maps';
import { Crumbs, Empty, Shell } from '@/components/Shell';
import { SAMPLE_NOTE, SOON_NOTE } from '@/lib/constants';
import { favoriteIds, followedIds, getBusiness } from '@/lib/data';
import { dayMonth, distance, hoursLabel, openLabel } from '@/lib/format';
import { routeUrl } from '@/lib/route-url';
import { getViewer } from '@/lib/viewer';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getBusiness((await getViewer()).point, (await params).id);
  if (!r) return {};
  const title = r.place.name;
  return { title, description: `${r.place.kind}. ${r.place.address}. ${r.place.about}`, openGraph: { title }, robots: r.place.sample ? { index: false } : undefined };
}

const CUT = { height: 110, width: 110, objectFit: 'cover', borderRadius: 18, border: '3px solid rgba(255,255,255,.7)', marginLeft: 8, filter: 'none' } as const;

export default async function BusinessPage({ params, searchParams }: Props) {
  const { id } = await params;
  const v = await getViewer();
  const r = await getBusiness(v.point, id);
  if (!r) notFound();
  const { place: b, offers, followers, reviews } = r;
  const [ids, followed] = await Promise.all([favoriteIds(v.user?.id), followedIds(v.user?.id)]);
  const saved = { ids, authed: !!v.user };
  const products = offers.filter((o) => o.type === 'product');
  const services = offers.filter((o) => o.type === 'service');
  const tabs = ([['mahsulotlar', 'Mahsulotlar', products.length], ['xizmatlar', 'Xizmatlar', services.length], ['izohlar', 'Izohlar', reviews.length], ['malumot', 'Ma’lumot', undefined]] as const)
    .filter(([key, , n]) => (key !== 'mahsulotlar' && key !== 'xizmatlar') || n);
  const wanted = (await searchParams).tab;
  const tab = tabs.find(([key]) => key === wanted)?.[0] ?? tabs[0][0];
  const cuts = [...new Set(offers.flatMap((o) => o.images.slice(0, 1)))].slice(0, 3);
  const reason = b.sample ? SAMPLE_NOTE : SOON_NOTE;
  const avg = reviews.length ? reviews.reduce((s, x) => s + x.rating, 0) / reviews.length : 0;

  return (
    <Shell sheet="nonav" cats={false} nav={false} top={<div className="mtop-row"><BackButton /><span className="grow" /><ShareButton title={b.name} businessId={b.id} /></div>}>
      <div className="bcover" style={{ backgroundImage: 'var(--g)', backgroundColor: '#376aca' }}><div className="cuts">{cuts.map((src) => <img key={src} src={src} alt="" style={CUT} />)}</div></div>
      <div className="bhead">
        <div>
          <Avatar b={b} size="xl" />
          <Crumbs items={[['Bosh sahifa', '/'], ['Bizneslar', '/qidiruv?tur=biznes']]} last={b.name} />
          <h1>{b.name}</h1>
          <div className="muted mt4">{b.kind}</div>
          <div className="flex center gap8 wrap mt8 small">{avg > 0 && <span className="b flex center gap4"><Star /> {avg.toFixed(1).replace('.', ',')} <span className="muted">({reviews.length})</span></span>}<span className="muted">{distance(b.km)}</span></div>
          <div className="flex center gap8 wrap mt6 small"><span className={b.open ? 'b green' : 'b muted'}>{b.open && <span className="dot" />} {openLabel(b.hours)}</span><span className="muted">· {b.address}</span></div>
        </div>
        <div className="bactions">
          {b.phone ? <TrackLink event="call" businessId={b.id} href={`tel:+${b.phone}`}><Icon name="phone" size={22} /> Qo‘ng‘iroq</TrackLink>
            : <span style={{ height: 68, borderRadius: 16, background: 'var(--grey)', color: 'var(--muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5, fontWeight: 700, fontSize: 13 }}><Icon name="phone" size={22} /> Qo‘ng‘iroq</span>}
          <OffButton icon="chat" reason={reason}>Chat</OffButton>
          <TrackLink event="route" businessId={b.id} href={routeUrl(b)}><Icon name="nav" /> Yo‘nalish</TrackLink>
          <FollowButton id={b.id} on={followed.has(b.id)} authed={saved.authed} />
        </div>
      </div>
      <div className="infochips">
        {b.deliveryPrice !== null && <span className="tag"><Icon name="truck" /> Yetkazib berish</span>}
        <span className="tag"><Icon name="clock" /> {hoursLabel(b.hours)}</span>
        <span className="tag"><Icon name="users" /> {followers} kuzatuvchi</span>
        {b.sample && <span className="tag">Namuna</span>}
      </div>
      {b.promoText && <div className="mt16"><Promo b={b} /></div>}
      <div className="tabs mt20">{tabs.map(([key, label, n]) => <Link key={key} scroll={false} className={tab === key ? 'on' : ''} href={`/b/${b.id}?tab=${key}`}>{label} {n !== undefined && <span className="cnt">{n}</span>}</Link>)}</div>

      {tab === 'mahsulotlar' && <div className="pgrid">{products.map((o) => <OfferCard key={o.id} o={o} saved={saved} />)}</div>}
      {tab === 'xizmatlar' && <div className="pgrid">{services.map((o) => <OfferCard key={o.id} o={o} saved={saved} />)}</div>}
      {tab === 'izohlar' && offers[0] && <ReviewButton className="btn btn-outline btn-block mb12" listing={offers[0]} />}
      {tab === 'izohlar' && (reviews.length ? <Reviews items={reviews} /> : <Empty icon="star" title="Hali izoh yo‘q" text="Bu biznesdan xarid qilgan bo‘lsangiz, tajribangiz bilan bo‘lishing." />)}
      {tab === 'malumot' && (
        <div className="two" style={{ marginTop: 0 }}>
          <div className="card">
            {b.about && <p style={{ whiteSpace: 'pre-wrap' }}>{b.about}</p>}
            {[['Manzil', b.address], ['Ish vaqti', hoursLabel(b.hours)], ['Cho‘ntakcha’da', `${dayMonth(b.createdAt)}dan beri`]].map(([k, val]) => <div className="kv" key={k}><span className="k">{k}</span><span className="v">{val}</span></div>)}
            <div className="btns mt12"><TrackLink event="route" businessId={b.id} href={routeUrl(b)} className="btn btn-primary"><Icon name="nav" /> Yo‘nalish</TrackLink></div>
          </div>
          <div className="mapbox" style={{ height: 300, position: 'relative' }}><MapView pins={[{ id: b.id, lat: b.lat, lng: b.lng, label: b.name, title: b.name }]} center={b} zoom={15} /></div>
        </div>
      )}
    </Shell>
  );
}
