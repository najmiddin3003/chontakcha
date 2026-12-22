import { q } from './db'

export type PushMessage = { title: string; body?: string; link?: string }

/** Telefon ilovasiga bildirishnoma (Expo Push orqali: Android — FCM, iPhone — APNs). */
export async function sendPush(userId: string, m: PushMessage) {
  const rows = await q<{ token: string }>(`select token from push_tokens where user_id = $1 limit 20`, [userId])
  if (!rows.length) return
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (process.env.EXPO_ACCESS_TOKEN) headers.authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`
  const res = await fetch(process.env.EXPO_PUSH_URL || 'https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers,
    body: JSON.stringify(rows.map((r) => ({ to: r.token, title: m.title, body: m.body || undefined, sound: 'default', channelId: 'default', data: { link: m.link || '/' } }))),
    signal: AbortSignal.timeout(8000),
  })
  const j = (await res.json().catch(() => null)) as { data?: { status: string; details?: { error?: string } }[] } | null
  // Ilova o‘chirilgan telefonlarning kalitlarini tozalaymiz.
  const dead = rows.filter((_, i) => j?.data?.[i]?.details?.error === 'DeviceNotRegistered').map((r) => r.token)
  for (const t of dead) await q(`delete from push_tokens where token = $1`, [t])
}
