import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { Avatar, OfferCard, Promo, ReviewButton, Reviews } from '@/components/Cards';
import { BackButton, FavButton, OffButton, ReportButton, ShareButton, TrackLink } from '@/components/Buttons';
import { Gallery } from '@/components/Gallery';
import { Icon } from '@/components/Icon';
import { Crumbs, Shell } from '@/components/Shell';
import { categoryName } from '@/lib/categories';
import { SAMPLE_NOTE, SOON_NOTE } from '@/lib/constants';
import { type Offer, favoriteIds, getOffer, getReviews } from '@/lib/data';
import { dayMonth, daysAgo, distance, hoursLabel, money, openLabel } from '@/lib/format';
import { routeUrl } from '@/lib/route-url';
import { countView } from '@/lib/services';
import { getViewer } from '@/lib/viewer';

type Props = { params: Promise<{ id: string }> };
const block = { display: 'block' };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getOffer((await getViewer()).point, (await params).id);
  if (!r) return {};
  const { offer: o } = r;
  const title = `${o.title} — ${money(o.price)} ${o.unit}`;
  const description = `${o.biz.name}, ${o.biz.address}. ${o.description}`.slice(0, 160);
  return { title, description, openGraph: { title, description, images: o.images.length ? [o.images[0]] : ['/og.png'] }, robots: o.biz.sample ? { index: false } : undefined };
}

export default async function ListingPage({ params }: Props) {
  const { id } = await params;
  const v = await getViewer();
  const r = await getOffer(v.point, id);
  if (!r) notFound();
  const { offer: o, same, similar } = r;
  const [ids, reviews] = await Promise.all([favoriteIds(v.user?.id), getReviews({ listingId: id })]);
  after(() => countView(id, o.businessId));
  const saved = { ids, authed: !!v.user };
  const reason = o.biz.sample ? SAMPLE_NOTE : SOON_NOTE;
  const route = (className: string) => <TrackLink event="route" businessId={o.businessId} href={routeUrl(o.biz)} className={className}><Icon name="nav" /> Yo‘nalish</TrackLink>;
  const chat = <OffButton icon="chat" className="btn btn-soft" reason={reason}>Chat</OffButton>;
  const main = o.bookable ? <OffButton icon="cal" className="btn btn-primary" reason={reason}>Band qilish</OffButton> : route('btn btn-primary');

  return (
    <Shell sheet="withbar" nav={false} bar={<div className="actionbar only-m">{chat}{main}</div>} top={
      <div className="mtop-row"><BackButton /><span className="grow" /><ShareButton title={o.title} businessId={o.businessId} /><FavButton id={o.id} on={ids.has(o.id)} authed={saved.authed} large /></div>}>
      <Crumbs items={[['Bosh sahifa', '/'], [categoryName(o.category), `/qidiruv?k=${o.category}`]]} last={o.title} />
      <div className="ldesk">
        <div><div><Gallery images={o.images} title={o.title}>
          {o.biz.sample && <span className="tag dark">Namuna</span>}
          {o.biz.deliveryPrice !== null && <span className="tag white"><Icon name="truck" /> Yetkaziladi</span>}
        </Gallery></div></div>
        <div>
          <div className="lhead">
            <div className="meta"><Link className="link" href={`/qidiruv?k=${o.category}`}>{categoryName(o.category)}</Link><span className="muted" style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Icon name="clock" size={16} /> Narx {daysAgo(o.priceConfirmedAt)} tasdiqlangan</span></div>
            <h1>{o.title}</h1>
            <div className="rat">{o.type === 'product' && <>
              {o.inStock ? <span className="tag green"><span className="dot" /> Mavjud</span> : <span className="tag">Tugagan</span>}
              {o.condition && <span className="tag">{o.condition === 'new' ? 'Yangi' : 'Ishlatilgan'}</span>}
            </>}</div>
            <div className={`bigprice${o.cheapest ? ' cheap' : ''}`}>{money(o.price)}<small>{o.unit}</small></div>
            <Best o={o} />
          </div>
          <div className="dactions only-d">{main}{chat}</div>
          <Link className="bc mt16" href={`/b/${o.businessId}`}>
            <Avatar b={o.biz} />
            <span className="grow">
              <span className="n" style={block}>{o.biz.name}</span>
              <span className="c" style={block}>{distance(o.km)} · {o.biz.address}</span>
              <span className={`small b ${o.open ? 'green' : 'muted'}`} style={{ ...block, marginTop: 3 }}>{openLabel(o.biz.hours)}</span>
            </span>
            <Icon name="chev" />
          </Link>
          {o.biz.deliveryPrice !== null && (
            <div className="card mt12 flex gap12 center"><span className="itile green"><Icon name="truck" /></span><div className="grow">
              <div className="b">Yetkazib berish bor — {o.biz.deliveryPrice ? `${money(o.biz.deliveryPrice)} so‘m` : 'bepul'}</div>
              {o.biz.deliveryNote && <div className="small muted">{o.biz.deliveryNote}</div>}
            </div></div>
          )}
          {o.biz.promoText && <div className="mt12"><Promo b={o.biz} /></div>}
          {o.biz.sample && <div className="note mt12"><Icon name="info" /><div>Bu namuna e’lon — sayt qanday ishlashini ko‘rsatish uchun. Chat va band qilish o‘chiq.</div></div>}
        </div>
      </div>

      {same.length > 1 && (
        <section className="sec">
          <div className="sec-h"><div><h2>Shu mahsulot yaqin atrofda</h2><div className="sub">{same.length} ta do‘kon · narxlarni do‘konlar o‘zi yangilaydi</div></div></div>
          <div className="offers">{same.map((x) => (
            <Link key={x.id} className={`offer${x.id === o.id ? ' me' : ''}`} href={`/e/${x.id}`}>
              <Avatar b={x.biz} size="sm" />
              <span className="grow"><span className="n" style={block}>{x.biz.name}</span><span className="s" style={block}>{distance(x.km)} · <span className={x.open ? 'green b' : ''}>{x.open ? 'Ochiq' : 'Yopiq'}</span>{x.biz.deliveryPrice !== null && ' · yetkazadi'}</span></span>
              <span className={`p${x.cheapest ? ' cheap' : ''}`}>{money(x.price)}<span style={block}>
                {x.cheapest ? <span className="tag solidgreen" style={{ height: 22, fontSize: 11 }}>Eng arzon</span> : x.id === o.id && <span className="tag blue" style={{ height: 22, fontSize: 11 }}>Siz ko‘ryapsiz</span>}
              </span></span>
            </Link>
          ))}</div>
          <Link className="btn btn-soft btn-block mt12" href={`/qidiruv?q=${encodeURIComponent(o.title)}&view=xarita`}><Icon name="map" /> Do‘konlarni xaritada ko‘rish</Link>
        </section>
      )}

      <div className="two">
        <section className="sec">
          <h2 className="mb12">Tavsif</h2>
          <div className="card">
            {o.description && <p style={{ whiteSpace: 'pre-wrap', fontSize: 15 }}>{o.description}</p>}
            {o.attributes.length > 0 && <div className="mt8">{o.attributes.map(([k, val]) => <Kv key={k} k={k} v={val} />)}</div>}
            <Kv k="Ish vaqti" v={hoursLabel(o.biz.hours)} />
          </div>
        </section>
        <section className="sec" id="izohlar">
          <div className="sec-h"><h2>Izohlar</h2><ReviewButton className="btn btn-outline btn-sm" listing={o} size={16} /></div>
          {reviews.length ? <Reviews items={reviews} /> : <div className="card tc"><p className="muted">Hali izoh yo‘q. Xarid qilgan bo‘lsangiz, birinchi bo‘lib baho qoldiring.</p></div>}
        </section>
      </div>

      {similar.length > 0 && <section className="sec"><h2 className="mb12">O‘xshash takliflar</h2><div className="hscroll">{similar.map((x) => <OfferCard key={x.id} o={x} saved={saved} />)}</div></section>}
      <div className="flex between center mt24 wrap gap8"><span className="small muted">E’lon: {dayMonth(o.createdAt)} · {money(o.views)} marta ko‘rilgan</span><ReportButton listingId={o.id} authed={saved.authed} /></div>
    </Shell>
  );
}

const Kv = ({ k, v }: { k: string; v: string }) => <div className="kv"><span className="k">{k}</span><span className="v">{v}</span></div>;

function Best({ o }: { o: Offer }) {
  if (o.cheapest) return <div className="bestbox green"><span className="ic-c"><Icon name="trend" /></span><div><b>Eng arzon narx</b><p>Yaqin atrofdagi {o.offers} ta do‘kon ichida eng arzoni.</p></div></div>;
  if (o.best) return <div className="bestbox"><span className="ic-c"><Icon name="thumb" /></span><div><b>Eng foydali taklif</b><p>Eng arzonidan {distance((o.nearerM ?? 0) / 1000)} yaqinroq{o.extra ? ` — atigi ${money(o.extra)} so‘m qimmat` : ''}.</p></div></div>;
  return null;
}
