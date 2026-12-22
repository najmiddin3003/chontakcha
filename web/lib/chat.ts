import { one, q } from './db'
import { logEvent } from './events'
import { newId } from './ids'
import { notify } from './notify'
import { allow } from './rate'
import { shortName } from './format'
import type { Msg } from './types'

export type Conv = {
  id: string
  business_id: string
  buyer_id: string
  listing_id: string | null
  last_text: string
  last_at: Date
  buyer_unread: number
  seller_unread: number
  blocked_by: 'buyer' | 'seller' | null
  owner_id: string | null
  biz_name: string
  biz_color: string
  biz_logo: string | null
  biz_phone: string | null
  biz_lat: number
  biz_lng: number
  biz_address: string
  buyer_name: string
  l_title: string | null
  l_photo: string | null
  l_price: number | null
  l_unit: string | null
}

export type { Msg }

export async function convFor(convId: string, userId: string): Promise<{ conv: Conv; role: 'buyer' | 'seller' } | null> {
  const conv = await one<Conv>(
    `select c.*, b.owner_id, b.name as biz_name, b.color as biz_color, b.logo_url as biz_logo, b.phone as biz_phone,
            b.lat as biz_lat, b.lng as biz_lng, b.address as biz_address, u.name as buyer_name,
            l.title as l_title, l.photos->>0 as l_photo, l.price as l_price, l.unit as l_unit
     from conversations c
     join businesses b on b.id = c.business_id
     join users u on u.id = c.buyer_id
     left join listings l on l.id = c.listing_id
     where c.id = $1`,
    [convId],
  )
  if (!conv) return null
  if (conv.buyer_id === userId) return { conv, role: 'buyer' }
  if (conv.owner_id === userId) return { conv, role: 'seller' }
  return null
}

type Open = { ok: true; id: string } | { ok: false; error: string; own?: boolean }

/** Xaridor sotuvchi bilan suhbat ochadi (yoki borini davom ettiradi). */
export async function openChatCore(userId: string, listingId: string | null, businessId: string | null): Promise<Open> {
  let bizId = businessId
  if (listingId) {
    const l = await one<{ business_id: string; is_sample: boolean }>(`select business_id, is_sample from listings where id = $1 and status <> 'deleted'`, [listingId])
    if (!l) return { ok: false, error: 'E’lon topilmadi' }
    if (l.is_sample) return { ok: false, error: 'Namuna e’lon — chat o‘chiq' }
    bizId = l.business_id
  }
  const b = await one<{ id: string; owner_id: string | null; is_sample: boolean; status: string }>(`select id, owner_id, is_sample, status from businesses where id = $1`, [bizId])
  if (!b || b.is_sample || !b.owner_id || b.status !== 'active') return { ok: false, error: 'Bu biznesga yozib bo‘lmaydi' }
  if (b.owner_id === userId) return { ok: false, error: 'Bu sizning biznesingiz', own: true }
  const conv = await one<{ id: string; created: boolean }>(
    `insert into conversations (id, business_id, buyer_id, listing_id) values ($1, $2, $3, $4)
     on conflict (business_id, buyer_id) do update set listing_id = coalesce(excluded.listing_id, conversations.listing_id)
     returning id, (xmax = 0) as created`,
    [newId(), b.id, userId, listingId],
  )
  if (conv!.created) await logEvent(b.id, listingId, 'chat', userId)
  return { ok: true, id: conv!.id }
}

/** Sotuvchi band qilgan xaridor bilan suhbat ochadi. */
export async function openChatWithBuyerCore(ownerId: string, bookingId: string): Promise<string | null> {
  const k = await one<{ business_id: string; user_id: string; listing_id: string; owner_id: string }>(
    `select k.business_id, k.user_id, k.listing_id, b.owner_id from bookings k join businesses b on b.id = k.business_id where k.id = $1`,
    [bookingId],
  )
  if (!k || k.owner_id !== ownerId) return null
  const conv = await one<{ id: string }>(
    `insert into conversations (id, business_id, buyer_id, listing_id) values ($1, $2, $3, $4)
     on conflict (business_id, buyer_id) do update set listing_id = excluded.listing_id returning id`,
    [newId(), k.business_id, k.user_id, k.listing_id],
  )
  return conv!.id
}

/** Suhbatni bloklash. Blokni faqat qo‘ygan tomon ola oladi. */
export async function setConvBlock(convId: string, userId: string, on: boolean): Promise<boolean> {
  const c = await convFor(convId, userId)
  if (!c) return false
  if (on) await q(`update conversations set blocked_by = $2 where id = $1 and blocked_by is null`, [convId, c.role])
  else await q(`update conversations set blocked_by = null where id = $1 and blocked_by = $2`, [convId, c.role])
  return true
}

export async function messagesAfter(convId: string, afterId = 0, limit = 300): Promise<Msg[]> {
  return q<Msg>(
    `select id, from_seller, body, created_at, listing_id from messages where conversation_id = $1 and id > $2 order by id asc limit ${Math.min(limit, 500)}`,
    [convId, afterId],
  )
}

export async function markRead(convId: string, role: 'buyer' | 'seller') {
  await q(`update conversations set ${role === 'buyer' ? 'buyer_unread' : 'seller_unread'} = 0 where id = $1 and ${role === 'buyer' ? 'buyer_unread' : 'seller_unread'} > 0`, [convId])
}

export async function postMessage(conv: Conv, role: 'buyer' | 'seller', userId: string, text: string): Promise<Msg | { error: string }> {
  const body = text.replace(/\r\n/g, '\n').trim().slice(0, 2000)
  if (!body) return { error: 'Xabar bo‘sh' }
  if (conv.blocked_by) return { error: conv.blocked_by === role ? 'Siz bu suhbatni bloklagansiz' : 'Suhbatdosh xabarlarni yopib qo‘ygan' }
  const recent = await one<{ n: number }>(
    `select count(*)::int as n from messages where conversation_id = $1 and sender_id = $2 and created_at > now() - interval '1 minute'`,
    [conv.id, userId],
  )
  if ((recent?.n ?? 0) > 20 || !(await allow('msg:' + userId, 200, 3600))) return { error: 'Juda tez yozyapsiz. Birozdan keyin urinib ko‘ring.' }
  const m = await one<Msg>(
    `insert into messages (conversation_id, sender_id, from_seller, body) values ($1, $2, $3, $4)
     returning id, from_seller, body, created_at, listing_id`,
    [conv.id, userId, role === 'seller', body],
  )
  const before = await one<{ buyer_unread: number; seller_unread: number }>(
    `update conversations set last_text = $2, last_at = now(),
       buyer_unread = buyer_unread + $3, seller_unread = seller_unread + $4
     where id = $1 returning buyer_unread, seller_unread`,
    [conv.id, body.slice(0, 200), role === 'seller' ? 1 : 0, role === 'buyer' ? 1 : 0],
  )
  // Qabul qiluvchiga Telegram xabari faqat birinchi o‘qilmagan xabarda (spam bo‘lmasin).
  const recipient = role === 'buyer' ? conv.owner_id : conv.buyer_id
  const unreadNow = role === 'buyer' ? before?.seller_unread : before?.buyer_unread
  if (recipient && unreadNow === 1) {
    const from = role === 'buyer' ? shortName(conv.buyer_name) : conv.biz_name
    await notify(
      recipient,
      { type: 'message', title: `Yangi xabar: ${from}`, body: body.slice(0, 140), link: `/xabarlar/${conv.id}` },
      { pref: 'messages', inApp: false },
    )
  }
  return m!
}
