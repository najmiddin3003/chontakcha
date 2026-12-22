import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { and, count, eq, gt, isNotNull, lt, sql } from 'drizzle-orm';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { db, schema } from '@/db';

const { users, sessions, loginRequests } = schema;
const SESSION_COOKIE = 'ch_session';
const LOGIN_COOKIE = 'ch_login';
const SESSION_DAYS = 90;
const LOGIN_MINUTES = 15;
const LOGIN_LIMIT = 40;

const token = (bytes = 32) => randomBytes(bytes).toString('base64url');
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const cookieOptions = (maxAge: number) => ({ httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge });

export type User = typeof users.$inferSelect;

async function userByToken(t: string | undefined): Promise<User | null> {
  if (!t) return null;
  const [row] = await db.select({ u: users }).from(sessions).innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, hash(t)), gt(sessions.expiresAt, sql`now()`), eq(users.blocked, false))).limit(1);
  return row?.u ?? null;
}

/** Sayt sahifalari va server amallari uchun: cookie orqali. */
export const currentUser = cache(async () => userByToken((await cookies()).get(SESSION_COOKIE)?.value));

/** Mobil API uchun: faqat Authorization sarlavhasi, cookie qabul qilinmaydi. */
export const bearerUser = (req: Request) => userByToken(req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]);

/** Faqat shu saytning ichki manziliga qaytaramiz. */
export const safeNext = (next: unknown) =>
  typeof next === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(next) && next.length < 300 && !next.startsWith('/kirish') ? next : '/';

export async function beginLogin(): Promise<{ poll: string; link: string; app: string } | { error: string }> {
  const bot = process.env.TELEGRAM_BOT_USERNAME;
  if (!bot || !process.env.TELEGRAM_BOT_TOKEN) return { error: 'Telegram orqali kirish hali sozlanmagan.' };
  const h = await headers();
  const ipHash = hash(`${process.env.TELEGRAM_WEBHOOK_SECRET}:${h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0] ?? 'local'}`);
  await db.delete(loginRequests).where(lt(loginRequests.expiresAt, sql`now() - interval '1 hour'`));
  const [{ n }] = await db.select({ n: count() }).from(loginRequests)
    .where(and(eq(loginRequests.ipHash, ipHash), gt(loginRequests.createdAt, sql`now() - interval '15 minutes'`)));
  if (n >= LOGIN_LIMIT) return { error: 'Juda ko‘p urinish. Birozdan keyin qayta urinib ko‘ring.' };
  const [poll, code] = [token(), token(18)];
  await db.insert(loginRequests).values({ pollHash: hash(poll), code, ipHash, expiresAt: new Date(Date.now() + LOGIN_MINUTES * 60_000) });
  return { poll, link: `https://t.me/${bot}?start=${code}`, app: `tg://resolve?domain=${bot}&start=${code}` };
}

/** Tasdiqlangan so'rovni bir marta sessiyaga almashtiradi. */
export async function finishLogin(poll: string | undefined): Promise<{ status: 'ok'; token: string } | { status: 'pending' | 'expired' | 'none' }> {
  if (!poll) return { status: 'none' };
  const pollHash = hash(poll);
  return db.transaction(async (tx) => {
    const [done] = await tx.delete(loginRequests)
      .where(and(eq(loginRequests.pollHash, pollHash), isNotNull(loginRequests.userId), gt(loginRequests.expiresAt, sql`now()`))).returning();
    if (done?.userId) {
      const t = token();
      await tx.insert(sessions).values({ tokenHash: hash(t), userId: done.userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) });
      return { status: 'ok' as const, token: t };
    }
    const [r] = await tx.select({ live: sql<boolean>`${loginRequests.expiresAt} > now()` }).from(loginRequests).where(eq(loginRequests.pollHash, pollHash));
    return { status: !r ? 'none' as const : r.live ? 'pending' as const : 'expired' as const };
  });
}

export async function rememberLogin(poll: string, next: string) {
  const jar = await cookies();
  jar.set(LOGIN_COOKIE, JSON.stringify([poll, next]), cookieOptions(LOGIN_MINUTES * 60));
}

export async function webLoginStatus() {
  const jar = await cookies();
  let poll: string | undefined, next = '/';
  try { [poll, next] = JSON.parse(jar.get(LOGIN_COOKIE)?.value ?? '[]'); } catch { /* buzilgan cookie — so'rov yo'q deb hisoblanadi */ }
  const r = await finishLogin(poll);
  if (r.status !== 'ok') return { status: r.status };
  jar.set(SESSION_COOKIE, r.token, cookieOptions(SESSION_DAYS * 86_400));
  jar.delete(LOGIN_COOKIE);
  return { status: 'ok' as const, next: safeNext(next) };
}

export async function endSession(t: string | undefined) {
  if (t) await db.delete(sessions).where(eq(sessions.tokenHash, hash(t)));
}

export async function webLogout() {
  const jar = await cookies();
  await endSession(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
}
