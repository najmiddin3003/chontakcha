/**
 * Butun yo‘l boshidan oxirigacha: ishlab turgan sayt + soxta Telegram serveri + vaqtinchalik baza.
 * Avval `npm run build`, keyin `npm run test:e2e`. Haqiqiy baza va botga tegmaydi.
 */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { after, before, test } from 'node:test'

const PORT = 3211
const TG_PORT = 3212
const HOOK = 'test-secret'
const ADMIN = '998900000099'
const base = `http://localhost:${PORT}`
const dir = mkdtempSync(tmpdir() + '/ch-e2e-')
type Sent = { method: string; chat_id?: number; text?: string; reply_markup?: { inline_keyboard?: { text: string; url?: string; callback_data?: string }[][] }; to?: string }
const sent: Sent[] = []
const tg = createServer((req, res) => {
  let body = ''
  req.on('data', (c) => (body += c)).on('end', () => {
    const j = JSON.parse(body || '{}')
    for (const x of Array.isArray(j) ? j : [j]) sent.push({ method: req.url!.split('/').pop()!, ...x })
    res.setHeader('content-type', 'application/json')
    res.end(req.url === '/push' ? '{"data":[{"status":"ok"}]}' : '{"ok":true,"result":{}}')
  })
})
const env = { ...process.env, DATABASE_URL: '', POSTGRES_URL: '', VERCEL: '', PGLITE_DIR: dir + '/db', APP_URL: 'https://sinov.example', TELEGRAM_API_URL: `http://localhost:${TG_PORT}`, EXPO_PUSH_URL: `http://localhost:${TG_PORT}/push`, TELEGRAM_BOT_TOKEN: '1:' + 'a'.repeat(30), TELEGRAM_BOT_USERNAME: 'sinov_bot', TELEGRAM_WEBHOOK_SECRET: HOOK, ADMIN_PHONES: '+' + ADMIN, REVIEW_CODE: 'tekshiruvchi-kodi', CRON_SECRET: 'cron' }
const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env, stdio: ['ignore', 'ignore', 'inherit'] })

before(async () => {
  tg.listen(TG_PORT)
  for (let i = 0; i < 80; i++) {
    if (await fetch(`${base}/api/v1/config`).then((r) => r.ok, () => false)) return
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('Sayt ishga tushmadi: avval npm run build')
})
after(() => {
  app.kill()
  tg.close()
  rmSync(dir, { recursive: true, force: true })
})

type Res = { status: number; j: any }
async function call(path: string, body?: unknown, token?: string): Promise<Res> {
  const r = await fetch(`${base}/api/v1/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: r.status, j: await r.json() }
}
const hook = (update: object, secret = HOOK) => fetch(`${base}/api/telegram/webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify(update) })
const who = (id: number) => ({ id, first_name: 'Odam' + id, last_name: 'Sinov' })
const msg = (id: number, m: object, secret?: string) => hook({ message: { message_id: 1, chat: { id, type: 'private' }, from: who(id), ...m } }, secret)
const tap = (id: number, data: string) => hook({ callback_query: { id: 'c', from: who(id), data, message: { message_id: 1, chat: { id }, text: 'x' } } })
const phone = (id: number) => `99890${String(id).padStart(7, '0')}`
const begin = async () => {
  const { j } = await call('auth/start', {})
  return { poll: j.poll as string, code: new URL(j.link).searchParams.get('start')! }
}
async function login(id: number, number = phone(id)): Promise<string> {
  const { poll, code } = await begin()
  await msg(id, { text: `/start ${code}` })
  await msg(id, { contact: { phone_number: number, user_id: id } })
  const { j } = await call('auth/status', { poll, device: 'sinov' })
  assert.equal(j.status, 'ok')
  return j.token
}
async function upload(token: string, bytes: Uint8Array, type = 'image/jpeg') {
  const f = new FormData()
  f.append('kind', 'l')
  f.append('file', new File([bytes as BlobPart], 'a.jpg', { type }))
  const r = await fetch(`${base}/api/upload`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: f })
  return { status: r.status, j: await r.json() }
}
const JPG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0])

test('kirish: birinchi marta raqam, keyin “Ha, bu men” so‘raladi; token bir marta beriladi', async () => {
  const token = await login(1)
  assert.equal((await call('me', undefined, token)).j.me.name, 'Odam1 Sinov')

  const { poll, code } = await begin()
  await msg(1, { text: `/start ${code}` })
  assert.equal((await call('auth/status', { poll })).j.status, 'awaiting_ok', 'tasdiqlamaguncha kirmaydi')
  await tap(2, `lg:${code}:ok`)
  assert.equal((await call('auth/status', { poll })).j.status, 'awaiting_ok', 'boshqa odam tasdiqlay olmaydi')
  await tap(1, `lg:${code}:ok`)
  assert.equal((await call('auth/status', { poll })).j.status, 'ok')
  assert.equal((await call('auth/status', { poll })).j.status, 'expired')
  assert.equal((await call('auth/status', { poll: code })).j.status, 'expired', 'Telegram havolasidagi kod sessiya bermaydi')
  const fin = await fetch(`${base}/api/auth/telegram/finish?t=${code}`, { redirect: 'manual' })
  assert.match(fin.headers.get('location')!, /xato=havola/)
})

test('rad etilgan, soxta webhook va birovning kontakti bilan kirib bo‘lmaydi', async () => {
  const a = await begin()
  await msg(1, { text: `/start ${a.code}` })
  await tap(1, `lg:${a.code}:no`)
  assert.equal((await call('auth/status', { poll: a.poll })).j.status, 'rejected')
  const b = await begin()
  assert.equal((await msg(3, { text: `/start ${b.code}` }, 'notogri')).status, 403)
  await msg(3, { text: `/start ${b.code}` })
  await msg(3, { contact: { phone_number: phone(1), user_id: 1 } })
  assert.equal((await call('auth/status', { poll: b.poll })).j.status, 'awaiting_contact')
})

test('kirmagan odam va noto‘g‘ri token', async () => {
  assert.equal((await call('me')).status, 401)
  assert.equal((await call('favorite', { id: 'n-tm', on: true })).status, 401)
  assert.equal((await call('home', undefined, 'a'.repeat(64))).status, 401)
  assert.equal((await call('listings/yoq')).status, 404)
  const home = await call('home')
  assert.ok(home.j.cheap.length && home.j.near.length && home.j.businesses.length)
  assert.doesNotMatch(JSON.stringify(await call('listings/' + home.j.cheap[0].id)), /owner_id|sub_until|tg_id|search_text/)
  const s = await call('search?q=' + encodeURIComponent('smartfon') + '&saralash=arzon')
  const prices = s.j.items.map((x: { price: number }) => x.price)
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b))
})

let seller = ''
let buyer = ''
let service = ''
const listing = (photo: string, o: object = {}) => ({ kind: 'product', photos: [photo], title: 'Sinov telefoni', category: 'phone', condition: 'new', price: 1000000, unit: 'so‘m', description: '', specs: [], available: true, delivery: false, delivery_fee: null, delivery_eta: '', delivery_area: '', booking: false, booking_start: 9, booking_end: 21, rooms: '', ...o })
const biz = { name: 'Sinov do‘koni', category: 'Boshqa', phone: '901112233', address: 'Navoiy 1', lat: 41.069, lng: 71.819, area: 'chortoq', open_time: '00:00', close_time: '00:00', days: '1234567', about: '', logo_url: null, delivery: false, delivery_fee: null, delivery_eta: '', delivery_area: '' }

test('sotuvchi: rasm yuklash, e’lon va biznes ochish', async () => {
  seller = await login(10)
  buyer = await login(11)
  assert.equal((await upload(seller, new TextEncoder().encode('<svg onload=alert(1)>'))).status, 400, 'rasm bo‘lmagan fayl o‘tmaydi')
  const up = await upload(seller, JPG)
  assert.equal(up.status, 200)
  assert.equal((await fetch(base + up.j.url)).headers.get('content-type'), 'image/jpeg')
  assert.equal((await call('seller/listings/save', { listing: listing(up.j.url) }, seller)).j.ok, false, 'biznes ma’lumotisiz bo‘lmaydi')
  const a = await call('seller/listings/save', { listing: listing(up.j.url), business: biz }, seller)
  assert.deepEqual([a.j.ok, a.j.newBusiness], [true, true])
  const b = await call('seller/listings/save', { listing: listing(up.j.url, { kind: 'service', category: 'leisure', title: 'Sinov xizmati', unit: 'so‘m/soat', price: 20000, booking: true, rooms: 'Zal, VIP' }) }, seller)
  service = b.j.id
  assert.equal((await call('listings/' + a.j.id, undefined, buyer)).j.business.name, 'Sinov do‘koni')
  assert.equal((await call('seller/listings/' + a.j.id, undefined, buyer)).status, 404, 'birovning e’lonini tahrirlab bo‘lmaydi')
  assert.equal((await call(`seller/listings/${a.j.id}/action`, { action: 'delete' }, buyer)).j.ok, false)
  assert.equal((await call('seller/panel', undefined, seller)).j.sub.state, 'trial')
})

test('band qilish: bir vaqtga faqat bitta odam tushadi', async () => {
  const day = (await call(`listings/${service}/slots`, undefined, buyer)).j.days[2].key
  const people = await Promise.all([20, 21, 22, 23, 24].map((i) => login(i)))
  const res = await Promise.all(people.map((t, i) => call('bookings/create', { listingId: service, day, start: 12 + (i % 2), hours: 2, room: 'VIP', note: '' }, t)))
  assert.equal(res.filter((r) => r.j.ok).length, 1, JSON.stringify(res.map((r) => r.j)))
  assert.equal((await call('bookings/create', { listingId: service, day, start: 12, hours: 2, room: 'Zal', note: '' }, buyer)).j.ok, true, 'boshqa xona bo‘sh')
  const own = await call('bookings/create', { listingId: service, day, start: 18, hours: 1, room: 'Zal', note: '' }, seller)
  assert.equal(own.j.ok, false)
  const rows = (await call('seller/bookings', undefined, seller)).j.rows
  assert.equal(rows.length, 2)
  assert.equal((await call(`seller/bookings/${rows[0].id}/decide`, { accept: true }, buyer)).j.ok, false, 'faqat sotuvchi tasdiqlaydi')
  assert.equal((await call(`seller/bookings/${rows[0].id}/decide`, { accept: true }, seller)).j.ok, true)
  assert.equal((await call(`seller/bookings/${rows[0].id}/decide`, { accept: false }, seller)).j.ok, false, 'ikki marta javob berilmaydi')
})

test('chat: yozish, begona o‘qiy olmaydi, push, bloklash va shikoyat', async () => {
  await call('me/push', { token: 'ExponentPushToken[abc123]', platform: 'ios' }, seller)
  const { id } = (await call('chats/open', { listingId: service }, buyer)).j
  assert.equal((await call(`chats/${id}/send`, { text: 'Hali bormi?' }, buyer)).j.ok, true)
  assert.ok(sent.some((s) => s.method === 'push' && s.to === 'ExponentPushToken[abc123]'), 'telefonga bildirishnoma ketadi')
  assert.equal((await call('chats/' + id, undefined, await login(1))).status, 404)
  assert.equal((await call('chats', undefined, seller)).j.rows[0].unread, 1)
  assert.equal((await call('chats/' + id, undefined, seller)).j.messages.length, 1)
  assert.equal((await call(`chats/${id}/block`, { on: true }, seller)).j.ok, true)
  assert.equal((await call(`chats/${id}/send`, { text: 'Alo' }, buyer)).j.ok, false)
  await call(`chats/${id}/block`, { on: false }, buyer)
  assert.equal((await call(`chats/${id}/send`, { text: 'Alo' }, buyer)).j.ok, false, 'blokni faqat qo‘ygan odam oladi')
  await call(`chats/${id}/block`, { on: false }, seller)
  assert.equal((await call(`chats/${id}/send`, { text: 'Alo' }, buyer)).j.ok, true)
  assert.equal((await call('report/chat', { id, reason: 'Firibgarlik' }, buyer)).j.ok, true)
})

test('baho va sotuvchi javobi', async () => {
  assert.equal((await call('reviews/create', { listingId: service, rating: 5, tags: ['Sifatli', 'yolg‘on'], body: 'Zo‘r' }, seller)).j.ok, false)
  assert.equal((await call('reviews/create', { listingId: service, rating: 5, tags: ['Sifatli', 'yolg‘on'], body: 'Zo‘r' }, buyer)).j.ok, true)
  const r = (await call('listings/' + service)).j.reviews[0]
  assert.deepEqual([r.rating, r.tags], [5, ['Sifatli']])
  assert.equal((await call(`seller/reviews/${r.id}/reply`, { text: 'Rahmat' }, seller)).j.ok, true)
})

test('tekshiruvchi kodi va chiqish', async () => {
  assert.equal((await call('auth/review', { code: 'xato' })).status, 401)
  const { j } = await call('auth/review', { code: 'tekshiruvchi-kodi' })
  assert.equal((await call('auth/logout', {}, j.token)).j.ok, true)
  assert.equal((await call('me', undefined, j.token)).status, 401)
})

test('hisobni o‘chirish: sotuvchining e’lonlari va sessiyasi ham ketadi', async () => {
  assert.equal((await call('me/delete', {}, seller)).j.ok, true)
  assert.equal((await call('me', undefined, seller)).status, 401)
  assert.equal((await call('listings/' + service)).status, 404)
})

test('sayt sahifalari va kunlik ish', async () => {
  for (const p of ['/', '/qidiruv?q=telefon', '/xarita', '/e/n-tm', '/kirish', '/sitemap.xml', '/robots.txt']) {
    const r = await fetch(base + p)
    assert.ok([200, 404].includes(r.status), p + ' ' + r.status)
  }
  assert.match((await fetch(base)).headers.get('content-security-policy')!, /default-src 'self'/)
  assert.equal((await fetch(`${base}/api/cron/daily`)).status, 401)
  assert.equal((await fetch(`${base}/api/cron/daily`, { headers: { authorization: 'Bearer cron' } })).status, 200)
})
