import { one, q } from './db'
import { newToken } from './ids'
import { allow, visitorKey } from './rate'
import { createApiSession, tokenHash } from './session'
import { botUsername, ensureWebhook, telegramEnabled } from './telegram'
import { appUrl } from './url'

type Begin = { ok: true; token: string; link: string; app: string } | { ok: false; error: string }

/** Telegram orqali kirishni boshlaydi: bir martalik havola yaratadi (15 daqiqa amal qiladi). */
export async function beginLogin(next: string, pollHash: string | null = null): Promise<Begin> {
  if (!telegramEnabled()) return { ok: false, error: 'Telegram bot hali ulanmagan. Administrator TELEGRAM_BOT_TOKEN ni qo‘shishi kerak.' }
  if (!(await allow('login:' + (await visitorKey()), 40, 900))) return { ok: false, error: 'Juda ko‘p urinish. 15 daqiqadan keyin qayta urinib ko‘ring.' }
  if (process.env.VERCEL_ENV === 'production' || process.env.APP_URL) {
    const w = await ensureWebhook(appUrl())
    if (!w.ok) console.error('webhook', w.error)
  }
  const username = await botUsername()
  if (!username) return { ok: false, error: 'Telegram bot bilan bog‘lanib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.' }
  const token = newToken(12)
  await q(`insert into login_tokens (token, next_path, poll_hash) values ($1, $2, $3)`, [token, next, pollHash])
  return { ok: true, token, link: `https://t.me/${username}?start=${token}`, app: `tg://resolve?domain=${username}&start=${token}` }
}

/** Ilova uchun: havoladan tashqari, faqat ilovada qoladigan maxfiy `poll` kaliti ham beriladi. */
export async function beginAppLogin() {
  const poll = newToken(32)
  const r = await beginLogin('/', tokenHash(poll))
  return r.ok ? { ok: true as const, poll, link: r.link, app: r.app } : r
}

export async function appLoginStatus(poll: string, device: string): Promise<{ status: string; token?: string }> {
  if (!/^[a-f0-9]{64}$/.test(poll)) return { status: 'expired' }
  const row = await one<{ token: string; status: string; user_id: string | null }>(
    `select token, status, user_id from login_tokens where poll_hash = $1 and not polled and created_at > now() - interval '15 minutes'`,
    [tokenHash(poll)],
  )
  if (!row) return { status: 'expired' }
  if (row.status !== 'confirmed' || !row.user_id) return { status: row.status }
  const used = await q(`update login_tokens set polled = true, linked = true where token = $1 and not polled returning token`, [row.token])
  if (!used.length) return { status: 'expired' }
  return { status: 'ok', token: await createApiSession(row.user_id, device) }
}
