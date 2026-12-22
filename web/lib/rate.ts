import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { one } from './db'

/** So‘rovlar chegarasi: `seconds` ichida `max` martadan oshsa false. Hisob bazada — barcha server nusxalari uchun umumiy. */
export async function allow(key: string, max: number, seconds: number): Promise<boolean> {
  const r = await one<{ n: number }>(
    `insert into rate_limits as r (k, n, reset_at) values ($1, 1, now() + ($2 || ' seconds')::interval)
     on conflict (k) do update set
       n = case when r.reset_at <= now() then 1 else r.n + 1 end,
       reset_at = case when r.reset_at <= now() then excluded.reset_at else r.reset_at end
     returning n`,
    [key, String(seconds)],
  )
  return (r?.n ?? 1) <= max
}

/** Mehmonlar uchun kalit: IP manzilning xeshi (IP o‘zi saqlanmaydi). */
export async function visitorKey(): Promise<string> {
  const h = await headers()
  const ip = h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0].trim() || 'local'
  return createHash('sha256').update('ch-ip:' + ip).digest('hex').slice(0, 24)
}
