// Mobil ilova API’si: /api/v1/*. O‘qish (GET) va yozish (POST) yo‘llari shu yerda, bitta jadvalda.
// Yozish amallari saytdagi server action’larning o‘zini chaqiradi — qoidalar ikkala joyda bir xil.
import { createHash, timingSafeEqual } from 'node:crypto'
import { after } from 'next/server'
import { cancelBooking, createBooking, submitReview } from '@/app/_actions/buyer'
import { blockChat } from '@/app/_actions/chat'
import { setNotify, updateProfile } from '@/app/_actions/prefs'
import { confirmAllPrices, createPromotion, decideBooking, deletePromotion, listingAction, replyReview, saveBusiness, saveListing, savePrices } from '@/app/_actions/seller'
import { reportChat, reportListing, reportReview, toggleFavorite, toggleFollow, trackEvent } from '@/app/_actions/social'
import { deleteAccountCore } from './account'
import type { Api, PublicBusiness, PublicListing, SellerBiz } from './api-types'
import { appleEnabled, appleLogin } from './apple'
import { busyHours, cfgOf } from './bookings'
import { myBusiness, subInfo } from './business'
import { convFor, markRead, messagesAfter, openChatCore, openChatWithBuyerCore, postMessage, type Conv } from './chat'
import { one, q } from './db'
import { logEvent } from './events'
import { addDays, DAY_MID, isoWeekday, shortName, tk, tkDate } from './format'
import { haversineKm } from './geo'
import { openState } from './hours'
import { newId } from './ids'
import { bizCards, bizRating, businessVisible, cards, cheapestGroups, getBusiness, getListing } from './listings'
import { appLoginStatus, beginAppLogin } from './login'
import { activePromo, businessReviews, conversations, countsFor, followerCount, followInfo, isFavorite, listingReviews, myBookings, notifications, profileStats, readNotifications, reviewTarget, savedIds, sellerBookings, sellerListings, sellerPromos, sellerReviews } from './queries'
import { allow, visitorKey } from './rate'
import { parseSearch } from './search'
import { sellerTodo, stats7, topListings } from './seller'
import { bearerToken, createApiSession, getUser, getViewer, tokenHash, type User } from './session'
import { similarPrices } from './similar'
import { telegramEnabled } from './telegram'
import type { BusinessFull, ListingFull } from './types'
import { appUrl } from './url'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}
const notFound = (what = 'Topilmadi') => new ApiError(404, what)

type Ctx = { user: User | null; id: string; query: URLSearchParams; body: Record<string, any> }
type Handler = (c: Ctx) => Promise<unknown>
/** `auth`: faqat kirgan foydalanuvchi uchun. */
type Route = { auth?: boolean; run: Handler }

const str = (v: unknown, max = 300) => String(v ?? '').slice(0, max)
const must = (u: User | null) => u as User

async function me(u: User): Promise<Api['me']> {
  const [counts, stats] = await Promise.all([countsFor(u.id), profileStats(u.id)])
  return { me: { id: u.id, name: u.name, phone: u.phone, area: u.area, notify: u.notify || {}, hasTelegram: Boolean(u.tg_id) }, counts, stats: stats! }
}

function publicListing(l: ListingFull): PublicListing {
  const { id, kind, title, category, condition, price, price_old, unit, description, specs, photos, available, delivery, delivery_fee, delivery_eta, delivery_area, booking, views, price_checked_at, created_at } = l
  return { id, kind, title, category, condition, price, price_old, unit, description, specs: specs || [], photos: photos || [], available, delivery, delivery_fee, delivery_eta, delivery_area, booking, views, price_checked_at, created_at }
}

async function publicBusiness(b: BusinessFull): Promise<PublicBusiness> {
  const v = await getViewer()
  const r = await bizRating(b.id)
  const { id, name, category, phone, address, area, lat, lng, open_time, close_time, days, about, logo_url, color, delivery, delivery_fee, delivery_eta, delivery_area, is_sample, created_at } = b
  return { id, name, category, phone, address, area, lat, lng, open_time, close_time, days, about, logo_url, color, delivery, delivery_fee, delivery_eta, delivery_area, is_sample, created_at, dist: haversineKm(v.lat, v.lng, lat, lng), rating: r.rating, reviews: r.n }
}

const sellerBiz = (b: BusinessFull): SellerBiz => {
  const { id, name, address, phone, color, logo_url, delivery, delivery_fee, delivery_eta, delivery_area, open_time, close_time, days } = b
  return { id, name, address, phone, color, logo_url, delivery, delivery_fee, delivery_eta, delivery_area, open_time, close_time, days }
}

async function own(u: User | null): Promise<BusinessFull> {
  const b = await myBusiness(must(u).id)
  if (!b) throw notFound('Biznes topilmadi')
  return b
}

async function conv(id: string, u: User | null) {
  const c = await convFor(id, must(u).id)
  if (!c) throw notFound('Suhbat topilmadi')
  if ((c.role === 'buyer' ? c.conv.buyer_unread : c.conv.seller_unread) > 0) await markRead(id, c.role)
  return c
}
const blockedState = (c: Conv, role: string) => (c.blocked_by ? (c.blocked_by === role ? ('me' as const) : ('them' as const)) : null)

/** Do‘kon ekspertlari (Google Play) uchun sinov hisobi: faqat REVIEW_CODE qo‘yilgan bo‘lsa ishlaydi. */
async function reviewLogin(code: string): Promise<string | null> {
  const want = process.env.REVIEW_CODE || ''
  const h = (s: string) => createHash('sha256').update(s).digest()
  if (want.length < 12 || !timingSafeEqual(h(want), h(code))) return null
  const u = await one<{ id: string; blocked: boolean }>(`select id, blocked from users where tg_id = 'review'`)
  if (u) return u.blocked ? null : u.id
  const id = newId()
  await q(`insert into users (id, tg_id, name) values ($1, 'review', 'Reviewer')`, [id])
  return id
}

const GET: Record<string, Route> = {
  config: { run: async (): Promise<Api['config']> => ({ apple: appleEnabled(), review: (process.env.REVIEW_CODE || '').length >= 12, telegram: telegramEnabled() }) },

  home: {
    run: async ({ user }): Promise<Api['home']> => {
      const v = await getViewer()
      const o = { lat: v.lat, lng: v.lng, userId: user?.id }
      const [cheap, all, businesses, counts] = await Promise.all([cheapestGroups({ ...o, limit: 10 }), cards({ ...o, limit: 24, sort: 'yaqin' }), bizCards({ ...o, limit: 8 }), user ? countsFor(user.id) : null])
      const ids = new Set(cheap.map((c) => c.id))
      return { cheap, near: all.filter((c) => !ids.has(c.id)).slice(0, 10), businesses, counts }
    },
  },

  search: {
    run: async ({ user, query }): Promise<Api['search']> => {
      const v = await getViewer()
      const s = parseSearch(Object.fromEntries(query))
      const o = { lat: v.lat, lng: v.lng, userId: user?.id }
      const isBiz = s.tur === 'biznes'
      const [items, businesses] = await Promise.all([
        isBiz
          ? []
          : cards({
              ...o,
              q: s.q,
              kind: s.tur === 'mahsulot' ? 'product' : s.tur === 'xizmat' ? 'service' : undefined,
              category: s.k || undefined,
              maxKm: s.km || undefined,
              minPrice: s.min || undefined,
              maxPrice: s.max || undefined,
              minRating: s.reyting || undefined,
              availableOnly: s.mavjud,
              delivery: s.yetkazish,
              openNow: s.ochiq,
              sort: s.saralash,
              limit: 200,
            }),
        isBiz || (s.q && s.tur === 'hammasi') ? bizCards({ ...o, q: s.q, limit: isBiz ? 60 : 2, maxKm: s.km || undefined, nameOnly: !isBiz }) : [],
      ])
      return { items, businesses, total: isBiz ? businesses.length : items.length }
    },
  },

  map: {
    run: async ({ user }): Promise<Api['map']> => {
      const v = await getViewer()
      return { items: await cards({ lat: v.lat, lng: v.lng, userId: user?.id, sort: 'yaqin', limit: 300, maxKm: 30 }) }
    },
  },

  'listings/:id': {
    run: async ({ user, id }): Promise<Api['listing']> => {
      const l = await getListing(id)
      const b = l && (await getBusiness(l.business_id))
      if (!l || !b) throw notFound('E’lon topilmadi')
      const owner = Boolean(user && b.owner_id === user.id)
      const visible = l.status === 'active' && businessVisible(b)
      if (!visible && !owner && !user?.is_admin) throw notFound('E’lon topilmadi')
      const v = await getViewer()
      const o = { lat: v.lat, lng: v.lng, userId: user?.id }
      const [offers, similar, reviews, fav, promo, business] = await Promise.all([
        cards({ ...o, normTitle: l.norm_title, unit: l.unit, sort: 'arzon', limit: 12 }),
        cards({ ...o, category: l.category, excludeId: l.id, sort: 'yaqin', limit: 12 }),
        listingReviews(l.id),
        isFavorite(user?.id, l.id),
        activePromo(b.id),
        publicBusiness(b),
      ])
      if (!owner && visible) after(() => logEvent(b.id, l.id, 'view', user?.id))
      return { listing: publicListing(l), business, visible, owner, sample: l.is_sample || b.is_sample, fav, offers, similar: similar.filter((s) => s.norm_title !== l.norm_title).slice(0, 10), reviews, promo, url: `${appUrl()}/e/${l.id}` }
    },
  },

  'businesses/:id': {
    run: async ({ user, id }): Promise<Api['business']> => {
      const b = await getBusiness(id)
      if (!b || b.status === 'deleted') throw notFound('Biznes topilmadi')
      const owner = Boolean(user && b.owner_id === user.id)
      if (!businessVisible(b) && !owner && !user?.is_admin) throw notFound('Biznes topilmadi')
      const v = await getViewer()
      const [items, reviews, promo, f, business] = await Promise.all([
        cards({ lat: v.lat, lng: v.lng, userId: user?.id, businessId: b.id, sort: 'yangi', limit: 200 }),
        businessReviews(b.id),
        activePromo(b.id),
        followInfo(b.id, user?.id || null),
        publicBusiness(b),
      ])
      return { business, owner, items, reviews, promo, followers: f?.followers ?? 0, following: Boolean(f?.following), url: `${appUrl()}/b/${b.id}` }
    },
  },

  'listings/:id/slots': {
    auth: true,
    run: async ({ user, id }): Promise<Api['slots']> => {
      const l = await getListing(id)
      const b = l && (await getBusiness(l.business_id))
      if (!l || !b || !l.booking || l.status !== 'active' || !businessVisible(b)) throw notFound('Bu xizmatni band qilib bo‘lmaydi')
      const cfg = cfgOf(l.booking_cfg)
      const today = tkDate()
      const keys = Array.from({ length: 7 }, (_, i) => addDays(today, i))
      const busy = await Promise.all(keys.map((k) => busyHours(l.id, k)))
      return {
        title: l.title, photo: l.photos?.[0] || null, biz_name: b.name, price: l.price, unit: l.unit, ...cfg, today, nowHour: tk().getUTCHours(),
        days: keys.map((key, i) => ({ key, top: i === 0 ? 'Bugun' : i === 1 ? 'Ertaga' : DAY_MID[isoWeekday(key) - 1], num: Number(key.slice(8)), busy: busy[i] })),
        blocked: b.owner_id === must(user).id ? 'own' : l.is_sample || b.is_sample ? 'sample' : null,
      }
    },
  },

  me: { auth: true, run: async ({ user }) => me(must(user)) },
  counts: { auth: true, run: async ({ user }): Promise<Api['counts']> => countsFor(must(user).id) },

  saved: {
    auth: true,
    run: async ({ user }): Promise<Api['saved']> => {
      const v = await getViewer()
      const o = { lat: v.lat, lng: v.lng, userId: must(user).id }
      const ids = await savedIds(o.userId)
      const [items, businesses] = await Promise.all([cards({ ...o, ids: ids.listings, limit: 200 }), bizCards({ ...o, ids: ids.businesses, limit: 100 })])
      return { items: items.sort((a, b) => ids.listings.indexOf(a.id) - ids.listings.indexOf(b.id)), businesses }
    },
  },

  chats: { auth: true, run: async ({ user, query }): Promise<Api['chats']> => ({ rows: await conversations(must(user).id, query.get('rol') || undefined), hasBiz: Boolean(await myBusiness(must(user).id)) }) },

  'chats/:id': {
    auth: true,
    run: async ({ user, id }): Promise<Api['chat']> => {
      const { conv: c, role } = await conv(id, user)
      const [messages, b] = await Promise.all([messagesAfter(id, 0, 500), getBusiness(c.business_id)])
      const buyer = role === 'buyer'
      const open = buyer && b ? openState(b) : null
      return {
        role, title: buyer ? c.biz_name : shortName(c.buyer_name), name: buyer ? c.biz_name : c.buyer_name, color: c.biz_color, logo: buyer ? c.biz_logo : null,
        online: open && { open: open.open, label: open.label }, business_id: c.business_id, phone: buyer ? c.biz_phone : null, lat: c.biz_lat, lng: c.biz_lng, blocked: blockedState(c, role),
        listing: c.listing_id && c.l_title ? { id: c.listing_id, title: c.l_title, photo: c.l_photo, price: c.l_price, unit: c.l_unit } : null,
        messages,
      }
    },
  },
  'chats/:id/messages': {
    auth: true,
    run: async ({ user, id, query }): Promise<Api['messages']> => {
      const { conv: c, role } = await conv(id, user)
      return { messages: await messagesAfter(id, Number(query.get('after')) || 0), blocked: blockedState(c, role) }
    },
  },

  notifications: {
    auth: true,
    run: async ({ user }): Promise<Api['notifications']> => {
      const rows = await notifications(must(user).id)
      if (rows.some((r) => !r.read)) after(() => readNotifications(must(user).id))
      return { rows }
    },
  },
  bookings: { auth: true, run: async ({ user }): Promise<Api['bookings']> => ({ rows: await myBookings(must(user).id) }) },
  'review-target': {
    auth: true,
    run: async ({ user, query }): Promise<Api['reviewTarget']> => {
      const u = must(user)
      const t = await reviewTarget(u.id, query.get('l') || undefined, query.get('b') || undefined)
      if (!t) throw notFound('Baho qoldirib bo‘lmaydi')
      return { name: t.biz.name, userName: shortName(u.name), listings: t.listings, initialListing: t.initialListing, existing: t.existing, blocked: t.biz.is_sample ? 'sample' : t.biz.owner_id === u.id ? 'own' : null }
    },
  },

  // ——— Sotuvchi ———
  'seller/panel': {
    auth: true,
    run: async ({ user }): Promise<Api['panel']> => {
      const b = await myBusiness(must(user).id)
      if (!b) return null
      const [stats, top, todo, counts] = await Promise.all([stats7(b.id), topListings(b.id), sellerTodo(b.id), countsFor(must(user).id)])
      return { biz: sellerBiz(b), sub: subInfo(b), stats, top, todo, counts }
    },
  },
  'seller/listings': { auth: true, run: async ({ user }): Promise<Api['sellerListings']> => ({ rows: await sellerListings((await own(user)).id) }) },
  'seller/listings/:id': {
    auth: true,
    run: async ({ user, id }): Promise<Api['sellerListing']> => {
      const b = await own(user)
      const l = await getListing(id)
      if (!l || l.business_id !== b.id) throw notFound('E’lon topilmadi')
      const cfg = cfgOf(l.booking_cfg)
      return {
        biz: sellerBiz(b),
        input: {
          id: l.id, kind: l.kind, photos: l.photos || [], title: l.title, category: l.category, condition: (l.condition as 'new' | 'used' | null) ?? null, price: l.price, unit: l.unit,
          description: l.description, specs: l.specs || [], available: l.available, delivery: l.delivery, delivery_fee: l.delivery_fee, delivery_eta: l.delivery_eta || '', delivery_area: l.delivery_area || '',
          booking: l.booking, booking_start: cfg.start, booking_end: cfg.end, rooms: cfg.rooms.join(', '),
        },
      }
    },
  },
  'seller/bookings': { auth: true, run: async ({ user }): Promise<Api['sellerBookings']> => ({ rows: await sellerBookings((await own(user)).id) }) },
  'seller/reviews': { auth: true, run: async ({ user }): Promise<Api['sellerReviews']> => ({ rows: await sellerReviews((await own(user)).id) }) },
  'seller/promos': {
    auth: true,
    run: async ({ user }): Promise<Api['sellerPromos']> => {
      const b = await own(user)
      return { rows: await sellerPromos(b.id), followers: await followerCount(b.id) }
    },
  },
  'seller/business': {
    auth: true,
    run: async ({ user }): Promise<Api['sellerBusiness']> => {
      const b = await myBusiness(must(user).id)
      if (!b) return null
      const { name, category, address, lat, lng, area, open_time, close_time, days, about, logo_url, delivery, delivery_fee } = b
      return { biz: { name, category, phone: b.phone || '', address, lat, lng, area, open_time, close_time, days, about, logo_url, delivery, delivery_fee, delivery_eta: b.delivery_eta || '', delivery_area: b.delivery_area || '' } }
    },
  },
  similar: { auth: true, run: async ({ query }): Promise<Api['similar']> => similarPrices({ title: query.get('t') || '', unit: query.get('u') || 'so‘m', category: query.get('k') || '', exclude: query.get('x') || '' }) },
}

function form(v: Record<string, unknown>): FormData {
  const f = new FormData()
  for (const [k, x] of Object.entries(v)) if (x != null) f.set(k, String(x))
  return f
}

const POST: Record<string, Route> = {
  // ——— Kirish ———
  'auth/start': { run: async () => beginAppLogin() },
  'auth/status': { run: async ({ body }) => appLoginStatus(str(body.poll), str(body.device, 80)) },
  'auth/apple': {
    run: async ({ body }) => {
      if (!appleEnabled()) throw notFound()
      const id = await appleLogin({ identityToken: str(body.identityToken, 5000), code: str(body.code, 1000), name: str(body.name, 60) })
      if (!id) throw new ApiError(401, 'Apple orqali kirib bo‘lmadi')
      return { ok: true, token: await createApiSession(id, str(body.device, 80)) }
    },
  },
  'auth/review': {
    run: async ({ body }) => {
      if (!(await allow('review:' + (await visitorKey()), 5, 3600))) throw new ApiError(429, 'Juda ko‘p urinish')
      const id = await reviewLogin(str(body.code))
      if (!id) throw new ApiError(401, 'Kod noto‘g‘ri')
      return { ok: true, token: await createApiSession(id, str(body.device, 80)) }
    },
  },
  'auth/logout': {
    auth: true,
    run: async () => {
      await q(`delete from api_sessions where token_hash = $1`, [tokenHash((await bearerToken())!)])
      return { ok: true }
    },
  },
  'me/delete': {
    auth: true,
    run: async ({ user }) => {
      await deleteAccountCore(must(user).id)
      return { ok: true }
    },
  },
  'me/update': { auth: true, run: async ({ body }) => updateProfile(null, form({ name: body.name, area: body.area })) },
  'me/notify': { auth: true, run: async ({ body }) => setNotify(body.key, Boolean(body.on)) },
  'me/push': {
    auth: true,
    run: async ({ user, body }) => {
      const token = str(body.token, 200)
      if (!/^Expo(nent)?PushToken\[[\w-]+\]$/.test(token)) throw new ApiError(400, 'Kalit noto‘g‘ri')
      await q(
        `insert into push_tokens (token, user_id, session_hash, platform) values ($1, $2, $3, $4)
         on conflict (token) do update set user_id = excluded.user_id, session_hash = excluded.session_hash, platform = excluded.platform`,
        [token, must(user).id, tokenHash((await bearerToken())!), str(body.platform, 10)],
      )
      return { ok: true }
    },
  },

  // ——— Xaridor ———
  favorite: { auth: true, run: async ({ body }) => toggleFavorite(str(body.id), Boolean(body.on)) },
  follow: { auth: true, run: async ({ body }) => toggleFollow(str(body.id), Boolean(body.on)) },
  track: { run: async ({ body }) => (await trackEvent(body.type, body.listingId ? str(body.listingId) : null, body.businessId ? str(body.businessId) : null), { ok: true }) },
  'report/listing': { run: async ({ body }) => reportListing(str(body.id), str(body.reason), str(body.note)) },
  'report/chat': { auth: true, run: async ({ body }) => reportChat(str(body.id), str(body.reason), str(body.note)) },
  'report/review': { auth: true, run: async ({ body }) => reportReview(str(body.id)) },
  'chats/open': {
    auth: true,
    run: async ({ user, body }) => openChatCore(must(user).id, body.listingId ? str(body.listingId) : null, body.businessId ? str(body.businessId) : null),
  },
  'chats/:id/send': {
    auth: true,
    run: async ({ user, id, body }) => {
      const c = await convFor(id, must(user).id)
      if (!c) throw notFound('Suhbat topilmadi')
      const m = await postMessage(c.conv, c.role, must(user).id, String(body.text || ''))
      return 'error' in m ? { ok: false, error: m.error } : { ok: true, message: m }
    },
  },
  'chats/:id/block': { auth: true, run: async ({ id, body }) => blockChat(id, Boolean(body.on)) },
  'bookings/create': { auth: true, run: async ({ body }) => createBooking({ listingId: str(body.listingId), day: str(body.day), start: Number(body.start), hours: Number(body.hours), room: body.room ? str(body.room) : null, note: str(body.note) }) },
  'bookings/:id/cancel': { auth: true, run: async ({ id }) => cancelBooking(id) },
  'reviews/create': { auth: true, run: async ({ body }) => submitReview({ listingId: str(body.listingId), bookingId: body.bookingId ? str(body.bookingId) : null, rating: Number(body.rating), tags: body.tags, body: str(body.body, 1000), photo: body.photo ? str(body.photo, 500) : null }) },

  // ——— Sotuvchi ———
  'seller/listings/save': { auth: true, run: async ({ body }) => saveListing(body.listing || {}, body.business || null, body.publish !== false) },
  'seller/listings/:id/action': { auth: true, run: async ({ id, body }) => listingAction(id, body.action) },
  'seller/prices/confirm': { auth: true, run: async () => confirmAllPrices() },
  'seller/prices/save': { auth: true, run: async ({ body }) => savePrices(body.updates) },
  'seller/business/save': { auth: true, run: async ({ body }) => saveBusiness(body as never) },
  'seller/bookings/:id/decide': { auth: true, run: async ({ id, body }) => decideBooking(id, Boolean(body.accept)) },
  'seller/bookings/:id/chat': {
    auth: true,
    run: async ({ user, id }) => {
      const c = await openChatWithBuyerCore(must(user).id, id)
      if (!c) throw notFound('Band topilmadi')
      return { ok: true, id: c }
    },
  },
  'seller/reviews/:id/reply': { auth: true, run: async ({ id, body }) => replyReview(id, String(body.text || '')) },
  'seller/promos/create': { auth: true, run: async ({ body }) => createPromotion(null, form({ body: body.body, listing: body.listing, until: body.until })) },
  'seller/promos/:id/delete': { auth: true, run: async ({ id }) => (await deletePromotion(id), { ok: true }) },
}

/** 'chats/abc/send' → 'chats/:id/send', id = 'abc'. Aniq yo‘l topilsa, u ustun. */
function match(table: Record<string, Route>, path: string[]): { route: Route; id: string } | null {
  const exact = path.join('/')
  if (Object.hasOwn(table, exact)) return { route: table[exact], id: '' }
  for (let i = path.length - 1; i > 0; i--) {
    const key = path.map((p, j) => (j === i ? ':id' : p)).join('/')
    if (Object.hasOwn(table, key)) return { route: table[key], id: path[i] }
  }
  return null
}

export async function handleApi(method: 'GET' | 'POST', path: string[], req: Request): Promise<Response> {
  const headers = { 'cache-control': 'private, no-store' }
  try {
    const m = match(method === 'GET' ? GET : POST, path)
    if (!m) throw notFound()
    const token = await bearerToken()
    // Bu API faqat ilova uchun: sayt cookie’si bilan ishlamaydi (boshqa sayt orqali soxta so‘rov yuborib bo‘lmaydi).
    const user = token ? await getUser() : null
    if (token && !user) throw new ApiError(401, 'Qaytadan kiring')
    if (m.route.auth && !user) throw new ApiError(401, 'Avval kiring')
    let body: Record<string, any> = {}
    if (method === 'POST') {
      const j = await req.json().catch(() => ({}))
      if (j && typeof j === 'object' && !Array.isArray(j)) body = j
    }
    const out = await m.route.run({ user, id: m.id, query: new URL(req.url).searchParams, body })
    return Response.json(out ?? null, { headers })
  } catch (e) {
    if (e instanceof ApiError) return Response.json({ ok: false, error: e.message }, { status: e.status, headers })
    console.error('api', path.join('/'), e)
    return Response.json({ ok: false, error: 'Serverda xatolik. Birozdan keyin urinib ko‘ring.' }, { status: 500, headers })
  }
}
