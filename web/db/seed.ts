/** Namuna do'kon va e'lonlar. Qayta ishga tushirsa ham takrorlanmaydi. O'chirish: npm run db:seed -- --remove */
import { eq } from 'drizzle-orm';
import { productKey } from '../lib/ranking';
import { db, schema } from './index';
import data from './seed-data.json';

if (process.argv.includes('--remove')) {
  await db.delete(schema.businesses).where(eq(schema.businesses.sample, true));
  console.log('Namunalar o‘chirildi');
  process.exit(0);
}

const YEAR = 2026;
const dec = (s: string) => `${YEAR}-12-${s.split('-')[0].padStart(2, '0')}`;
const day = (s: string) => new Date(`${dec(s)}T09:00:00+05:00`);
const ORDER = ['n-nm-cola', 'n-nm-tom', 'n-tm-sp128', 'n-tm-wash8', 'n-tm-dryer', 'n-bm-cola', 'n-bm-tom', 'n-az-sp128', 'n-az-sp256', 'n-ux-plumb', 'n-ux-repair', 'n-ip-sp128', 'n-ip-sp256', 'n-ip-spm256', 'n-nb-hair', 'n-nb-dryer', 'n-ta-wash', 'n-db-tom', 'n-mp-wash8', 'n-mp-sp128', 'n-qm-sofa', 'n-ca-ps', 'n-cv-car'];

await db.transaction(async (tx) => {
  for (const s of data.shops) {
    const [days, time] = [s.hours.replace(/ [\d:–]+$/, ''), s.hours.match(/(\d\d:\d\d)–(\d\d:\d\d)$/)!];
    const deliv = data.listings.find((l) => l.shop === s.id && l.deliv);
    await tx.insert(schema.businesses).values({
      id: s.id, name: s.name, kind: s.kind, about: s.about, initials: s.initials, color: s.color, address: s.address, lat: s.lat, lng: s.lng,
      hours: { days: days === 'Har kuni' ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6], open: time[1], close: time[2] },
      promoText: s.promoText, promoUntil: s.promo ? dec(s.promo) : null,
      deliveryPrice: deliv?.deliv ? Number(deliv.deliv.replace(/\D/g, '')) : null, deliveryNote: deliv?.delivSub ?? null,
      sample: true, createdAt: day(s.since),
    }).onConflictDoNothing();
  }
  for (const l of data.listings) {
    const product = l.tags.includes('Mavjud');
    await tx.insert(schema.listings).values({
      id: l.id, businessId: l.shop, type: product ? 'product' : 'service', category: l.cat, title: l.title, productKey: productKey(l.title),
      description: l.desc ?? '', price: l.price, unit: l.unit, condition: product ? (l.tags.includes('Ishlatilgan') ? 'used' : 'new') : null,
      attributes: l.kv as [string, string][], images: [l.img], bookable: l.book,
      priceConfirmedAt: day(l.posted), createdAt: day(l.posted), position: ORDER.indexOf(l.id),
    }).onConflictDoNothing();
  }
});
console.log(`Namunalar: ${data.shops.length} do‘kon, ${data.listings.length} e’lon`);
process.exit(0);
