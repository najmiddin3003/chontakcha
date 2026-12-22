/**
 * Kirish va akkaunt oqimi, boshidan oxirigacha: soxta Telegram serveri + ishlab turgan sayt.
 * Ishga tushirish: npm run test:e2e (bazada namunalar bo'lishi kerak).
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import postgres from 'postgres';

const [PORT, TG_PORT, SECRET] = [3111, 3112, 'test-secret'];
const base = `http://localhost:${PORT}`;
const sent: { chat_id: number; text: string }[] = [];
const telegram = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c)).on('end', () => { sent.push(JSON.parse(body)); res.end('{"ok":true}'); });
});
const sql = postgres(process.env.DATABASE_URL!);
const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], {
  env: { ...process.env, TELEGRAM_API_URL: `http://localhost:${TG_PORT}`, TELEGRAM_BOT_TOKEN: 't', TELEGRAM_BOT_USERNAME: 'test_bot', TELEGRAM_WEBHOOK_SECRET: SECRET }, stdio: 'ignore',
});
const TG = 900_000_001;

before(async () => {
  telegram.listen(TG_PORT);
  for (let i = 0; i < 60; i++) { if (await fetch(`${base}/robots.txt`).then((r) => r.ok, () => false)) return; await new Promise((r) => setTimeout(r, 250)); }
  throw new Error('Sayt ishga tushmadi: avval npm run build');
});
after(async () => {
  await sql`delete from users where telegram_id >= ${TG} and telegram_id < ${TG + 10}`;
  await sql.end(); app.kill(); telegram.close();
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
const bot = (message: object, id = TG, secret = SECRET) =>
  post('/api/telegram', { message: { chat: { id, type: 'private' }, from: { id, first_name: 'Aziz', last_name: 'Rahimov' }, ...message } }, { 'x-telegram-bot-api-secret-token': secret });
const status = async (poll: string) => (await post('/api/v1/auth/status', { poll })).json();
const start = async () => { const r = await (await post('/api/v1/auth/start', {})).json(); return { poll: r.poll as string, code: new URL(r.link).searchParams.get('start')! }; };
const contact = (id: number) => ({ contact: { phone_number: '+998901234567', user_id: id } });
const bearer = (t: string) => ({ authorization: `Bearer ${t}` });

async function login(id = TG) {
  const { poll, code } = await start();
  await bot({ text: `/start ${code}` }, id);
  await bot(contact(id), id);
  const r = await status(poll);
  assert.equal(r.status, 'ok');
  return { token: r.token as string, poll };
}

test('Telegram orqali kirish, token faqat bir marta beriladi', async () => {
  const { poll, code } = await start();
  assert.equal((await status(poll)).status, 'pending');
  await bot({ text: `/start ${code}` });
  assert.match(sent.at(-1)!.text, /Raqamni yuborish/);
  assert.equal((await status(poll)).status, 'pending', 'raqam yuborilmaguncha kirmaydi');
  await bot(contact(TG));
  const r = await status(poll);
  assert.equal(r.status, 'ok');
  assert.equal((await status(poll)).status, 'none');
  const me = await (await fetch(`${base}/api/v1/me`, { headers: bearer(r.token) })).json();
  assert.deepEqual([me.name, me.phone], ['Aziz Rahimov', '998901234567']);
});

test('birovning kontakti, soxta webhook va havola kodi bilan kirib bo‘lmaydi', async () => {
  const { poll, code } = await start();
  assert.equal((await bot({ text: `/start ${code}` }, TG + 1, 'notogri')).status, 401);
  await bot({ text: `/start ${code}` }, TG + 1);
  await bot(contact(TG), TG + 1);
  assert.equal((await status(poll)).status, 'pending');
  assert.equal((await status(code)).status, 'none', 'Telegram havolasidagi kod sessiya bermaydi');
});

test('saqlash, kuzatish, shikoyat va chiqish', async () => {
  const { token } = await login();
  assert.equal((await post('/api/v1/favorites', { listingId: 'n-nm-cola', on: true })).status, 401);
  assert.equal((await post('/api/v1/favorites', { listingId: 'n-nm-cola', on: true }, bearer(token))).status, 200);
  assert.equal((await post('/api/v1/favorites', { listingId: 'yoq', on: true }, bearer(token))).status, 400);
  assert.equal((await post('/api/v1/follows', { businessId: 'n-tm', on: true }, bearer(token))).status, 200);
  const saved = await (await fetch(`${base}/api/v1/saved`, { headers: bearer(token) })).json();
  assert.deepEqual([saved.offers.map((o: { id: string }) => o.id), saved.places.map((p: { id: string }) => p.id)], [['n-nm-cola'], ['n-tm']]);
  assert.equal((await post('/api/v1/reports', { listingId: 'n-nm-cola', reason: 'Firibgarlik' }, bearer(token))).status, 200);
  assert.equal((await post('/api/v1/reports', { listingId: 'n-nm-cola', reason: 'x' }, bearer(token))).status, 400);
  assert.equal((await post('/api/v1/reviews', { listingId: 'n-nm-cola', rating: 5 }, bearer(token))).status, 400, 'namunaga izoh yo‘q');
  await post('/api/v1/auth/logout', {}, bearer(token));
  assert.equal((await fetch(`${base}/api/v1/me`, { headers: bearer(token) })).status, 401);
});

test('bloklangan odam kira olmaydi', async () => {
  const { token } = await login(TG + 2);
  await sql`update users set blocked = true where telegram_id = ${TG + 2}`;
  assert.equal((await fetch(`${base}/api/v1/me`, { headers: bearer(token) })).status, 401);
  const { poll, code } = await start();
  await bot({ text: `/start ${code}` }, TG + 2);
  await bot(contact(TG + 2), TG + 2);
  assert.equal((await status(poll)).status, 'pending');
});

test('akkaunt o‘chirilsa hamma ma’lumoti ketadi', async () => {
  const { token } = await login(TG + 3);
  await post('/api/v1/favorites', { listingId: 'n-nm-cola', on: true }, bearer(token));
  assert.equal((await fetch(`${base}/api/v1/me`, { method: 'DELETE', headers: bearer(token) })).status, 200);
  assert.equal((await fetch(`${base}/api/v1/me`, { headers: bearer(token) })).status, 401);
  assert.equal((await sql`select 1 from users where telegram_id = ${TG + 3}`).length, 0);
});

test('API ichki ma’lumotni chiqarmaydi', async () => {
  const text = await (await fetch(`${base}/api/v1/listings/n-tm-sp128`)).text();
  assert.doesNotMatch(text, /ownerId|paidUntil|telegram|productKey/);
  assert.equal((await fetch(`${base}/api/v1/listings/yoq`)).status, 404);
});
