import 'server-only';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { REPORT_REASONS } from './constants';
import { today } from './format';

/** Yozuv amallari. Sayt (lib/actions.ts) va mobil API bitta qoidadan foydalanadi. */
export type Result = { ok: true } | { ok: false; error: string };
const ok: Result = { ok: true };
const fail = (error: string): Result => ({ ok: false, error });
const Id = z.string().min(1).max(64);

const listing = async (id: string) =>
  (await db.select({ id: schema.listings.id, businessId: schema.listings.businessId, sample: schema.businesses.sample, ownerId: schema.businesses.ownerId })
    .from(schema.listings).innerJoin(schema.businesses, eq(schema.listings.businessId, schema.businesses.id)).where(eq(schema.listings.id, id)).limit(1))[0];

export async function setFavorite(userId: string, listingId: unknown, on: unknown): Promise<Result> {
  const v = z.tuple([Id, z.boolean()]).safeParse([listingId, on]);
  if (!v.success || !(await listing(v.data[0]))) return fail('E’lon topilmadi');
  const row = { userId, listingId: v.data[0] };
  if (v.data[1]) await db.insert(schema.favorites).values(row).onConflictDoNothing();
  else await db.delete(schema.favorites).where(and(eq(schema.favorites.userId, userId), eq(schema.favorites.listingId, row.listingId)));
  return ok;
}

export async function setFollow(userId: string, businessId: unknown, on: unknown): Promise<Result> {
  const v = z.tuple([Id, z.boolean()]).safeParse([businessId, on]);
  if (!v.success) return fail('Do‘kon topilmadi');
  const [id, follow] = v.data;
  if (!follow) await db.delete(schema.follows).where(and(eq(schema.follows.userId, userId), eq(schema.follows.businessId, id)));
  else {
    const [b] = await db.select({ id: schema.businesses.id }).from(schema.businesses).where(eq(schema.businesses.id, id));
    if (!b) return fail('Do‘kon topilmadi');
    await db.insert(schema.follows).values({ userId, businessId: id }).onConflictDoNothing();
  }
  return ok;
}

export async function report(userId: string, listingId: unknown, reason: unknown, details: unknown): Promise<Result> {
  const v = z.tuple([Id, z.enum(REPORT_REASONS), z.string().trim().max(300)]).safeParse([listingId, reason, details ?? '']);
  if (!v.success || !(await listing(v.data[0]))) return fail('E’lon topilmadi');
  await db.insert(schema.reports).values({ userId, listingId: v.data[0], reason: v.data[1], details: v.data[2] })
    .onConflictDoUpdate({ target: [schema.reports.userId, schema.reports.listingId], set: { reason: v.data[1], details: v.data[2], resolvedAt: null } });
  return ok;
}

export async function review(userId: string, listingId: unknown, rating: unknown, body: unknown): Promise<Result> {
  const v = z.tuple([Id, z.number().int().min(1).max(5), z.string().trim().max(1000)]).safeParse([listingId, rating, body ?? '']);
  if (!v.success) return fail('Bahoni tanlang');
  const l = await listing(v.data[0]);
  if (!l || l.sample) return fail('Namuna e’longa izoh qoldirib bo‘lmaydi');
  if (l.ownerId === userId) return fail('O‘z do‘koningizga baho bera olmaysiz');
  const [, stars, text] = v.data;
  await db.insert(schema.reviews).values({ userId, businessId: l.businessId, listingId: l.id, rating: stars, body: text })
    .onConflictDoUpdate({ target: [schema.reviews.userId, schema.reviews.businessId, schema.reviews.listingId], set: { rating: stars, body: text } });
  return ok;
}

export async function deleteUser(userId: string): Promise<Result> {
  await db.delete(schema.users).where(eq(schema.users.id, userId));
  return ok;
}

export async function countEvent(businessId: string, event: 'view' | 'call' | 'route' | 'share') {
  await db.execute(sql`insert into stats (day, business_id, event, count) select ${today()}::date, id, ${event}, 1 from businesses where id = ${businessId}
    on conflict (day, business_id, event) do update set count = stats.count + 1`);
}

export async function countView(listingId: string, businessId: string) {
  await db.update(schema.listings).set({ views: sql`${schema.listings.views} + 1` }).where(eq(schema.listings.id, listingId));
  await countEvent(businessId, 'view');
}
