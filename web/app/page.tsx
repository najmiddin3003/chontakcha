import Link from 'next/link';
import { AreaPicker, Intro } from '@/components/Area';
import { OfferCard, PlaceCard } from '@/components/Cards';
import { Icon } from '@/components/Icon';
import { HeroMap } from '@/components/Maps';
import { SectionHead, Shell } from '@/components/Shell';
import { CATEGORIES } from '@/lib/categories';
import { favoriteIds, home } from '@/lib/data';
import { shortMoney } from '@/lib/format';
import { getViewer } from '@/lib/viewer';

const POPULAR = ['Smartfon', 'Pomidor', 'Kir yuvish mashinasi', 'Avtomoyka', 'PlayStation'];
const BENEFITS = ['Mahsulot va xizmatlaringizni rasm bilan joylang', 'Xaridorlar chat va qo‘ng‘iroq orqali to‘g‘ridan-to‘g‘ri yozadi', 'Narxlaringizni bir tugma bilan tasdiqlang'];

export default async function Home() {
  const v = await getViewer();
  const [h, ids] = await Promise.all([home(v.point), favoriteIds(v.user?.id)]);
  const saved = { ids, authed: !!v.user };
  const pins = h.pins.map((o) => ({ id: o.id, lat: o.biz.lat, lng: o.biz.lng, label: shortMoney(o.price, o.unit), cheap: o.cheapest, title: `${o.title} — ${o.biz.name}` }));

  const top = (
    <>
      <div className="mtop-row">
        <Link className="logo-tile" aria-label="Cho‘ntakcha" href="/"><img src="/brand/logo_mark.webp" alt="" width={30} height={30} /></Link>
        <AreaPicker current={v.area.id} label={v.me ? 'Joylashuvingiz' : v.area.label} grow />
        <Link className="cbtn" aria-label="Saqlanganlar" href="/saqlanganlar"><Icon name="heart" size={22} /></Link>
        <Link className="cbtn" aria-label="Bildirishnomalar" href="/bildirishnomalar"><Icon name="bell" size={22} /></Link>
      </div>
      <form className="msearch" role="search" action="/qidiruv"><Icon name="search" /><input placeholder="Nima qidiryapsiz?" aria-label="Qidiruv" enterKeyHint="search" name="q" /></form>
    </>
  );

  return (
    <Shell top={top} tab="home">
      <section className="hero">
        <div className="l">
          <div className="eyebrow">Har doim cho‘ntagingizda foyda</div>
          <h1>Yaqin atrofda <span>eng arzon</span> narxni toping</h1>
          <p>{v.area.name} do‘konlaridagi narxlarni solishtiring — eng yaqin va eng arzonini bir qarashda ko‘ring.</p>
          <div className="pop">Ko‘p qidiriladi:{POPULAR.map((q) => <Link key={q} className="chip soft sm" href={`/qidiruv?q=${encodeURIComponent(q)}`}>{q}</Link>)}</div>
        </div>
        <div className="r">
          <HeroMap pins={pins} center={v.point} me={v.me} />
          <div className="over"><div className="grow"><b>Hammasi xaritada</b><div className="small muted">Narxlar do‘konlar joylashuvi bilan</div></div><Link className="btn btn-primary btn-sm" href="/xarita">Xaritani ochish</Link></div>
        </div>
      </section>

      <section className="sec">
        <h2 className="only-d sec-h">Kategoriyalar</h2>
        <div className="cats">{CATEGORIES.filter((c) => c.image).map((c) => <Link key={c.id} className="cat" href={`/qidiruv?k=${c.id}`}><span className="ci"><img src={c.image} alt="" loading="lazy" /></span>{c.short ?? c.name}</Link>)}</div>
      </section>

      {h.cheapest.length > 0 && (
        <section className="sec">
          <SectionHead title="Eng arzon narxlar" sub="Bir xil mahsulot yaqin do‘konlar bo‘yicha solishtirildi" href="/qidiruv?saralash=arzon" />
          <div className="hscroll">{h.cheapest.map((o, i) => <OfferCard key={o.id} o={o} saved={saved} count eager={i < 2} />)}</div>
        </section>
      )}

      <section className="sec"><div className="promo">
        <div>
          <div className="eyebrow g">Cho‘ntakcha Business</div>
          <h3>Do‘koningizni yaqin atrofdagi xaridorlarga ko‘rsating</h3>
          <ul className="only-d">{BENEFITS.map((b) => <li key={b}><Icon name="check" /> {b}</li>)}</ul>
          <p className="only-m">Birinchi oy bepul, keyin oyiga 17 000 so‘m</p>
          <Link className="btn btn-primary only-m" href="/biznes/elon/yangi">Biznes ochish <Icon name="chev" size={18} /></Link>
        </div>
        <div className="box only-d">
          <div className="small" style={{ opacity: 0.8 }}>Obuna</div>
          <div style={{ fontSize: 40, fontWeight: 800, marginTop: 4 }}>17 000 <small style={{ fontSize: 16, opacity: 0.8 }}>so‘m / oy</small></div>
          <Link className="btn btn-white btn-block mt16" href="/biznes/elon/yangi">Biznes ochish <Icon name="chev" size={18} /></Link>
          <p className="small mt12" style={{ opacity: 0.75, maxWidth: 'none' }}>Birinchi oy bepul. Karta talab qilinmaydi.</p>
        </div>
        <img className="mark" src="/brand/logo_mark_white.webp" alt="" />
      </div></section>

      {h.nearest.length > 0 && (
        <section className="sec">
          <SectionHead title="Yaqiningizdagi takliflar" href="/qidiruv?saralash=yaqin" />
          <div className="pgrid m6">{h.nearest.map((o) => <OfferCard key={o.id} o={o} saved={saved} />)}</div>
        </section>
      )}

      {h.places.length > 0 && (
        <section className="sec">
          <SectionHead title="Yaqin atrofdagi bizneslar" href="/qidiruv?tur=biznes" />
          <div className="bscroll">{h.places.map((b) => <PlaceCard key={b.id} b={b} />)}</div>
        </section>
      )}

      {h.places.some((b) => b.sample) && <p className="sample-bar"><span className="tag">Beta</span> “Namuna” belgili e’lonlar saytni ko‘rsatish uchun qo‘yilgan.</p>}
      {v.isNew && <Intro />}
    </Shell>
  );
}
