import Link from 'next/link';
import type { Offer, Place, Review } from '@/lib/data';
import { dayMonth, distance, money } from '@/lib/format';
import { SAMPLE_REVIEW_NOTE } from '@/lib/constants';
import { FavButton, OffButton } from './Buttons';
import { Icon, Stars } from './Icon';

export type Saved = { ids: Set<string>; authed: boolean };

function Badge({ o, count }: { o: Offer; count?: boolean }) {
  if (o.cheapest) return <span className="tag solidgreen"><Icon name="trend" /> Eng arzon{count && ` · ${o.offers} do‘kon`}</span>;
  if (o.best) return <span className="tag white" style={{ color: 'var(--link)' }}><Icon name="thumb" /> Eng foydali</span>;
  if (o.biz.deliveryPrice !== null) return <span className="tag white"><Icon name="truck" /> Yetkaziladi</span>;
  if (o.bookable) return <span className="tag white"><Icon name="cal" /> Band qilish</span>;
  return null;
}

export const Photo = ({ src, alt = '', eager }: { src?: string; alt?: string; eager?: boolean }) => src
  ? <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
  : <span style={{ display: 'grid', placeItems: 'center', height: '100%', color: '#9aa3b5' }}><Icon name="image" size={32} /></span>;

export function OfferCard({ o, saved, count, eager }: { o: Offer; saved: Saved; count?: boolean; eager?: boolean }) {
  return (
    <div className="pc">
      <Link className="ph" href={`/e/${o.id}`}>
        <Photo src={o.images[0]} alt={o.title} eager={eager} />
        <span className="tl">{o.biz.sample && <span className="tag dark">Namuna</span>}</span>
        <span className="bl"><Badge o={o} count={count} /></span>
      </Link>
      <div className="fav"><FavButton id={o.id} on={saved.ids.has(o.id)} authed={saved.authed} /></div>
      <Link href={`/e/${o.id}`}>
        <div className={`pr${o.cheapest ? ' cheap' : ''}`}>{money(o.price)}<small>{o.unit}</small></div>
        <div className="ti ellipsis">{o.title}</div>
        <div className="me"><Icon name="pin" size={14} /><span className="ellipsis">{distance(o.km)} · {o.biz.name}</span></div>
      </Link>
    </div>
  );
}

export function OfferRow({ o, saved }: { o: Offer; saved: Saved }) {
  return (
    <div className="rc">
      <Link className="ph" href={`/e/${o.id}`}>
        <Photo src={o.images[0]} />
        {o.biz.sample && <span style={{ position: 'absolute', left: 6, top: 6 }}><span className="tag dark" style={{ height: 22, fontSize: 11 }}>Namuna</span></span>}
      </Link>
      <Link className="bd" href={`/e/${o.id}`}>
        <div className="ti ellipsis">{o.title}</div>
        <div className={`pr${o.cheapest ? ' cheap' : ''}`}>{money(o.price)}<small>{o.unit}</small></div>
        <div className="me"><span className="ellipsis" style={{ maxWidth: '100%' }}>{o.biz.name} · {distance(o.km)}</span></div>
        <div className="tags">
          {o.cheapest && <span className="tag solidgreen"><Icon name="trend" /> Eng arzon</span>}
          {o.best && <span className="tag blue"><Icon name="thumb" /> Eng foydali</span>}
          <OpenTag open={o.open} />
          {o.biz.deliveryPrice !== null && <span className="tag"><Icon name="truck" /> Yetkaziladi</span>}
          {o.bookable && <span className="tag blue"><Icon name="cal" /> Band qilish</span>}
        </div>
      </Link>
      <div className="fav"><FavButton id={o.id} on={saved.ids.has(o.id)} authed={saved.authed} /></div>
    </div>
  );
}

export const OpenTag = ({ open }: { open: boolean }) => open ? <span className="tag green"><span className="dot" />Ochiq</span> : <span className="tag">Yopiq</span>;

export const Avatar = ({ b, size = '' }: { b: { color: string; initials: string }; size?: string }) => <span className={`avatar ${size}`.trim()} style={{ background: b.color }}>{b.initials}</span>;

const block = { display: 'block' };

export const PlaceCard = ({ b }: { b: Place }) => (
  <Link className="bc" href={`/b/${b.id}`}>
    <Avatar b={b} />
    <span className="grow">
      <span className="n ellipsis" style={block}>{b.name}</span>
      <span className="c ellipsis" style={block}>{b.kind}</span>
      <span className="m"><span>{distance(b.km)}</span><OpenTag open={b.open} />{b.sample && <span className="tag">Namuna</span>}</span>
    </span>
  </Link>
);

export const Promo = ({ b }: { b: Place | Offer['biz'] }) => b.promoText ? (
  <div className="promo-card"><span className="itile"><Icon name="tag" /></span><div><div className="e">Aksiya{b.promoUntil && ` · ${dayMonth(b.promoUntil)}gacha`}</div><b>{b.promoText}</b></div></div>
) : null;

export const ReviewButton = ({ listing, className, size }: { listing: Offer; className: string; size?: number }) => listing.biz.sample
  ? <OffButton icon="star" size={size} dim={false} className={className} reason={SAMPLE_REVIEW_NOTE}>Baho qoldirish</OffButton>
  : <Link className={className} href={`/baho/${listing.id}`}><Icon name="star" size={size} /> Baho qoldirish</Link>;

export function Reviews({ items }: { items: Review[] }) {
  const avg = items.reduce((s, r) => s + r.rating, 0) / items.length;
  return (
    <>
      <div className="rsum mb12">
        <div className="tc"><div className="big">{avg.toFixed(1).replace('.', ',')}</div><Stars n={avg} /></div>
        <div className="bars">{[5, 4, 3, 2, 1].map((n) => {
          const c = items.filter((r) => r.rating === n).length;
          return <div className="bar" key={n}><span>{n}</span><i><b style={{ width: `${(c / items.length) * 100}%` }} /></i><span>{c}</span></div>;
        })}</div>
      </div>
      {items.map((r) => (
        <div className="review" key={r.id}>
          <div className="top"><span className="avatar sm" style={{ background: '#5C7194' }}>{r.author[0]}</span><div className="grow"><b>{r.author}</b><div className="small muted">{dayMonth(r.createdAt)}</div></div><Stars n={r.rating} /></div>
          {r.body && <div className="body">{r.body}</div>}
          {r.reply && <div className="reply"><b>Do‘kon javobi</b>{r.reply}</div>}
        </div>
      ))}
    </>
  );
}
