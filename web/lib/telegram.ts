import 'server-only';
import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { db, schema } from '@/db';

const { users, loginRequests } = schema;
const site = () => process.env.SITE_URL ?? '';

async function send(chatId: number, text: string, reply_markup?: unknown) {
  const base = process.env.TELEGRAM_API_URL ?? 'https://api.telegram.org';
  try {
    const r = await fetch(`${base}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chatId, text, reply_markup }), signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error('Telegram sendMessage', r.status, (await r.text()).slice(0, 200));
  } catch (e) {
    // Javob xabari ketmasa ham kirish bazada tasdiqlangan: webhook'ni xato bilan qaytarmaymiz.
    console.error('Telegram sendMessage', e instanceof Error ? e.message : e);
  }
}

type From = { id: number; first_name?: string; last_name?: string };
export type Update = { message?: { chat: { id: number; type: string }; from?: From; text?: string; contact?: { phone_number: string; user_id?: number } } };

const live = () => gt(loginRequests.expiresAt, sql`now()`);
const WARNING = 'Agar saytda “Kirish” tugmasini o‘zingiz bosmagan bo‘lsangiz, raqamni yubormang.';

export async function handleUpdate({ message: m }: Update) {
  if (!m?.from || m.chat.type !== 'private') return;
  const [chat, from] = [m.chat.id, m.from];

  const code = m.text?.match(/^\/start ([\w-]{10,64})$/)?.[1];
  if (code) {
    const [r] = await db.update(loginRequests).set({ telegramId: from.id }).where(and(eq(loginRequests.code, code), live())).returning();
    if (!r) return send(chat, `Havola eskirgan. Saytga qaytib, “Telegram orqali kirish”ni qayta bosing: ${site()}/kirish`);
    return send(chat, `Cho‘ntakcha’ga kirish uchun pastdagi “Raqamni yuborish” tugmasini bosing.\n\n${WARNING}`, {
      keyboard: [[{ text: '📱 Raqamni yuborish', request_contact: true }]], resize_keyboard: true, one_time_keyboard: true,
    });
  }

  if (m.contact) {
    // Birovning kontaktini yuborib uning nomidan kirishning oldini oladi.
    if (m.contact.user_id !== from.id) return send(chat, 'Faqat o‘zingizning raqamingizni yuboring — “Raqamni yuborish” tugmasi orqali.');
    const phone = m.contact.phone_number.replace(/\D/g, '');
    const [r] = await db.select().from(loginRequests).where(and(eq(loginRequests.telegramId, from.id), live())).orderBy(desc(loginRequests.createdAt)).limit(1);
    if (!r) return send(chat, `Kirish so‘rovi topilmadi yoki eskirgan. Saytda qayta urinib ko‘ring: ${site()}/kirish`, { remove_keyboard: true });
    const name = [from.first_name, from.last_name].filter(Boolean).join(' ').slice(0, 80) || 'Foydalanuvchi';
    const [u] = await db.insert(users).values({ telegramId: from.id, phone, name })
      .onConflictDoUpdate({ target: users.telegramId, set: { phone } }).returning();
    if (u.blocked) return send(chat, 'Bu hisob ma’muriyat tomonidan bloklangan.', { remove_keyboard: true });
    await db.update(loginRequests).set({ userId: u.id }).where(eq(loginRequests.pollHash, r.pollHash));
    return send(chat, 'Tayyor! Saytga yoki ilovaga qayting — avtomatik kirasiz.', { remove_keyboard: true });
  }

  return send(chat, `Assalomu alaykum! Yaqin do‘konlar narxlarini solishtirish uchun saytga kiring: ${site()}`);
}
