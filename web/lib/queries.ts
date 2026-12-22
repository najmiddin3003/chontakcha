// Sahifalar va mobil API birga ishlatadigan so‘rovlar: sayt va ilova bir xil ma’lumotni ko‘rsatadi.
import { one, q } from './db'
import { addDays, tkDate } from './format'
import type { ConvRow, Counts, MyBooking, NotifRow, Promo, PromoRow, Review, SellerBooking, SellerListing, SellerReview } from './types'

export async function countsFor(userId: string): Promise<Counts> {
  const r = await one<{ msgs: number; notifs: number; bk: number; biz_id: string | null }>(
    `select
       (select coalesce(sum(buyer_unread), 0)::int from conversations where buyer_id = $1)
       + (select coalesce(sum(c.seller_unread), 0)::int from conversations c join businesses b on b.id = c.business_id where b.owner_id = $1) as msgs,
       (select count(*)::int from notifications where user_id = $1 and not read) as notifs,
       (select count(*)::int from bookings k join businesses b on b.id = k.business_id where b.owner_id = $1 and k.status = 'pending') as bk,
       (select id from businesses where owner_id = $1 limit 1) as biz_id`,
    [userId],
  )
  return { msgs: r?.msgs ?? 0, notifs: r?.notifs ?? 0, bk: r?.bk ?? 0, bizId: r?.biz_id ?? null }
}

export const activePromo = (businessId: string) =>
  one<Promo>(
    `select body, until from promotions where business_id = $1 and (until is null or until >= to_char(now() + interval '5 hours', 'YYYY-MM-DD')) order by created_at desc limit 1`,
    [businessId],
  )

export const listingReviews = (listingId: string) =>
  q<Review>(
    `select r.id, r.user_id, r.rating, r.body, r.tags, r.reply, r.created_at, r.photo_url, u.name
     from reviews r join users u on u.id = r.user_id where r.listing_id = $1 order by r.created_at desc limit 20`,
    [listingId],
  )

export const businessReviews = (businessId: string) =>
  q<Review>(
    `select r.id, r.user_id, r.rating, r.body, r.tags, r.reply, r.created_at, r.photo_url, u.name, l.title as l_title
     from reviews r join users u on u.id = r.user_id left join listings l on l.id = r.listing_id
     where r.business_id = $1 order by r.created_at desc limit 50`,
    [businessId],
  )

export const followInfo = (businessId: string, userId: string | null) =>
  one<{ followers: number; following: boolean }>(
    `select (select count(*)::int from follows where business_id = $1) as followers,
            exists (select 1 from follows where business_id = $1 and user_id = $2) as following`,
    [businessId, userId],
  )

export async function isFavorite(userId: string | null | undefined, listingId: string): Promise<boolean> {
  if (!userId) return false
  return Boolean(await one(`select 1 from favorites where user_id = $1 and listing_id = $2`, [userId, listingId]))
}

export async function savedIds(userId: string): Promise<{ listings: string[]; businesses: string[] }> {
  const [f, b] = await Promise.all([
    q<{ listing_id: string }>(`select listing_id from favorites where user_id = $1 order by created_at desc`, [userId]),
    q<{ business_id: string }>(`select business_id from follows where user_id = $1`, [userId]),
  ])
  return { listings: f.map((r) => r.listing_id), businesses: b.map((r) => r.business_id) }
}

export async function conversations(userId: string, rol?: string): Promise<ConvRow[]> {
  const rows = await q<ConvRow>(
    `select c.id, case when c.buyer_id = $1 then 'buyer' else 'seller' end as role,
            b.name as biz_name, b.color as biz_color, b.logo_url as biz_logo, u.name as buyer_name, l.title as l_title,
            c.last_text, c.last_at, case when c.buyer_id = $1 then c.buyer_unread else c.seller_unread end as unread
     from conversations c
     join businesses b on b.id = c.business_id
     join users u on u.id = c.buyer_id
     left join listings l on l.id = c.listing_id
     where (c.buyer_id = $1 or b.owner_id = $1)
       and (c.last_text <> '' or c.buyer_id = $1)
     order by c.last_at desc limit 200`,
    [userId],
  )
  if (rol === 'sotuvchi') return rows.filter((r) => r.role === 'seller')
  if (rol === 'xaridor') return rows.filter((r) => r.role === 'buyer')
  return rows
}

export const notifications = (userId: string) =>
  q<NotifRow>(`select id, type, title, body, link, read, created_at from notifications where user_id = $1 order by id desc limit 100`, [userId])

export const readNotifications = (userId: string) => q(`update notifications set read = true where user_id = $1 and not read`, [userId])

export const myBookings = (userId: string) =>
  q<MyBooking>(
    `select k.id, k.day, k.start_hour, k.hours, k.room, k.price, k.status, k.note, k.listing_id, l.title, l.unit, k.business_id,
            b.name as biz_name, b.color as biz_color, b.logo_url as biz_logo, b.lat, b.lng, b.is_sample,
            exists (select 1 from reviews r where r.user_id = k.user_id and r.listing_id = k.listing_id) as reviewed
     from bookings k join listings l on l.id = k.listing_id join businesses b on b.id = k.business_id
     where k.user_id = $1 order by k.day desc, k.start_hour desc limit 200`,
    [userId],
  )

export type ProfileStats = { saved: number; bookings: number; pending: number; follows: number }
export const profileStats = (userId: string) =>
  one<ProfileStats>(
    `select (select count(*)::int from favorites where user_id = $1) as saved,
            (select count(*)::int from bookings where user_id = $1 and status in ('pending','confirmed') and day >= to_char(now() + interval '5 hours', 'YYYY-MM-DD')) as bookings,
            (select count(*)::int from bookings where user_id = $1 and status = 'pending') as pending,
            (select count(*)::int from follows where user_id = $1) as follows`,
    [userId],
  )

/** “Baho qoldirish” sahifasi uchun: biznes, uning e’lonlari va foydalanuvchining oldingi bahosi. */
export async function reviewTarget(userId: string, listingId?: string, businessId?: string) {
  let bizId = businessId || ''
  if (listingId) bizId = (await one<{ business_id: string }>(`select business_id from listings where id = $1`, [listingId]))?.business_id || ''
  const biz = await one<{ id: string; name: string; owner_id: string | null; is_sample: boolean }>(`select id, name, owner_id, is_sample from businesses where id = $1`, [bizId])
  if (!biz) return null
  const listings = await q<{ id: string; title: string }>(`select id, title from listings where business_id = $1 and status = 'active' order by views desc limit 50`, [biz.id])
  if (!listings.length) return null
  const initialListing = listingId && listings.some((x) => x.id === listingId) ? listingId : listings[0].id
  const existing = await one<{ rating: number; tags: string[]; body: string }>(`select rating, tags, body from reviews where user_id = $1 and listing_id = $2`, [userId, initialListing])
  return { biz, listings, initialListing, existing }
}

// ——— Sotuvchi ———

export const sellerBookings = (businessId: string) =>
  q<SellerBooking>(
    `select k.id, k.day, k.start_hour, k.hours, k.room, k.note, k.status, l.title, u.name as buyer, k.created_at
     from bookings k join listings l on l.id = k.listing_id join users u on u.id = k.user_id
     where k.business_id = $1 and k.day >= $2 and k.status in ('pending', 'confirmed')
     order by k.day, k.start_hour`,
    [businessId, addDays(tkDate(), -1)],
  )

export const sellerListings = (businessId: string) =>
  q<SellerListing>(
    `select l.id, l.title, l.price, l.unit, l.photos->>0 as photo, l.status, l.available, l.views, l.price_checked_at, l.created_at, l.kind,
            (select count(*)::int from favorites f where f.listing_id = l.id) as saves
     from listings l where l.business_id = $1 and l.status <> 'deleted' order by l.created_at desc`,
    [businessId],
  )

export const sellerReviews = (businessId: string) =>
  q<SellerReview>(
    `select r.id, r.rating, r.body, r.tags, r.reply, r.created_at, u.name, l.title
     from reviews r join users u on u.id = r.user_id left join listings l on l.id = r.listing_id
     where r.business_id = $1 order by r.created_at desc limit 300`,
    [businessId],
  )

export const sellerPromos = (businessId: string) =>
  q<PromoRow>(
    `select p.id, p.body, p.until, p.reach, p.created_at, l.title, l.photos->>0 as photo from promotions p left join listings l on l.id = p.listing_id where p.business_id = $1 order by p.created_at desc limit 30`,
    [businessId],
  )

export const followerCount = async (businessId: string) => (await one<{ n: number }>(`select count(*)::int as n from follows where business_id = $1`, [businessId]))?.n ?? 0
