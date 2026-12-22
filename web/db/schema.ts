import { sql } from 'drizzle-orm';
import {
  bigint, boolean, check, date, doublePrecision, index, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex,
} from 'drizzle-orm/pg-core';

const id = () => text('id').primaryKey().default(sql`gen_random_uuid()::text`);
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

/** Haftalik ish vaqti: days 1 = dushanba … 7 = yakshanba, close < open bo'lsa yarim tundan o'tadi. */
export type Hours = { days: number[]; open: string; close: string };

export const users = pgTable('users', {
  id: id(),
  telegramId: bigint('telegram_id', { mode: 'number' }).notNull().unique(),
  phone: text('phone').notNull(),
  name: text('name').notNull(),
  role: text('role', { enum: ['user', 'admin'] }).notNull().default('user'),
  blocked: boolean('blocked').notNull().default(false),
  createdAt: createdAt(),
});

export const sessions = pgTable('sessions', {
  /** Tokenning SHA-256 xeshi; tokenning o'zi bazada saqlanmaydi. */
  tokenHash: text('token_hash').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
}, (t) => [index('sessions_user').on(t.userId)]);

export const loginRequests = pgTable('login_requests', {
  /** Brauzer yoki ilovada qoladigan maxfiy qismning xeshi. */
  pollHash: text('poll_hash').primaryKey(),
  /** Telegram havolasida ketadigan kod. U bilan sessiya olib bo'lmaydi. */
  code: text('code').notNull().unique(),
  telegramId: bigint('telegram_id', { mode: 'number' }),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  ipHash: text('ip_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
}, (t) => [index('login_requests_ip').on(t.ipHash, t.createdAt), index('login_requests_tg').on(t.telegramId)]);

export const businesses = pgTable('businesses', {
  id: id(),
  ownerId: text('owner_id').references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  kind: text('kind').notNull(),
  about: text('about').notNull().default(''),
  initials: text('initials').notNull(),
  color: text('color').notNull(),
  phone: text('phone'),
  address: text('address').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  hours: jsonb('hours').$type<Hours>().notNull(),
  promoText: text('promo_text'),
  promoUntil: date('promo_until'),
  deliveryPrice: integer('delivery_price'),
  deliveryNote: text('delivery_note'),
  sample: boolean('sample').notNull().default(false),
  hidden: boolean('hidden').notNull().default(false),
  /** Obuna shu sanagacha to'langan; namuna do'konlarda null. */
  paidUntil: timestamp('paid_until', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index('businesses_geo').on(t.lat, t.lng), index('businesses_owner').on(t.ownerId)]);

export const listings = pgTable('listings', {
  id: id(),
  businessId: text('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
  type: text('type', { enum: ['product', 'service'] }).notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  /** Bir xil mahsulotni do'konlararo solishtirish kaliti (lib/ranking.ts dagi productKey). */
  productKey: text('product_key').notNull(),
  description: text('description').notNull().default(''),
  price: bigint('price', { mode: 'number' }).notNull(),
  unit: text('unit').notNull().default('so‘m'),
  condition: text('condition', { enum: ['new', 'used'] }),
  attributes: jsonb('attributes').$type<[string, string][]>().notNull().default([]),
  images: jsonb('images').$type<string[]>().notNull().default([]),
  bookable: boolean('bookable').notNull().default(false),
  inStock: boolean('in_stock').notNull().default(true),
  hidden: boolean('hidden').notNull().default(false),
  views: integer('views').notNull().default(0),
  priceConfirmedAt: timestamp('price_confirmed_at', { withTimezone: true }).notNull().defaultNow(),
  position: integer('position').notNull().default(0),
  createdAt: createdAt(),
}, (t) => [
  index('listings_business').on(t.businessId), index('listings_category').on(t.category), index('listings_product').on(t.productKey),
  check('listings_price_positive', sql`${t.price} > 0`),
]);

export const favorites = pgTable('favorites', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  listingId: text('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.listingId] })]);

export const follows = pgTable('follows', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  businessId: text('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.businessId] }), index('follows_business').on(t.businessId)]);

export const reviews = pgTable('reviews', {
  id: id(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  businessId: text('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
  listingId: text('listing_id').references(() => listings.id, { onDelete: 'set null' }),
  rating: smallint('rating').notNull(),
  body: text('body').notNull().default(''),
  reply: text('reply'),
  createdAt: createdAt(),
}, (t) => [
  index('reviews_business').on(t.businessId), uniqueIndex('reviews_once').on(t.userId, t.businessId, t.listingId),
  check('reviews_rating', sql`${t.rating} between 1 and 5`),
]);

export const reports = pgTable('reports', {
  id: id(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  listingId: text('listing_id').notNull().references(() => listings.id, { onDelete: 'cascade' }),
  reason: text('reason').notNull(),
  details: text('details').notNull().default(''),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('reports_once').on(t.userId, t.listingId)]);

/** Kunlik anonim statistika: kim bosgani saqlanmaydi. */
export const stats = pgTable('stats', {
  day: date('day').notNull(),
  businessId: text('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
  event: text('event', { enum: ['view', 'call', 'route', 'share'] }).notNull(),
  count: integer('count').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.day, t.businessId, t.event] })]);
