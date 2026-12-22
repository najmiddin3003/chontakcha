'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { one, q } from '@/lib/db'
import { newId } from '@/lib/ids'
import { adminPhones, clearSessionCookie, setSessionCookie } from '@/lib/session'
import { beginLogin } from '@/lib/login'
import { safeNext } from '@/lib/url'

export async function startTelegramLogin(next: string): Promise<{ ok: true; link: string; app: string } | { ok: false; error: string }> {
  const r = await beginLogin(safeNext(next))
  if (!r.ok) return r
  const jar = await cookies()
  jar.set('ch_lt', r.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 900 })
  return { ok: true, link: r.link, app: r.app }
}

export async function logout() {
  await clearSessionCookie()
  redirect('/')
}

export async function demoAllowed(): Promise<boolean> {
  // Bu forma istalgan raqam bilan kiritadi, shuning uchun joylangan saytda (Vercel) hech qachon yoqilmaydi.
  return process.env.NODE_ENV !== 'production' || (process.env.ALLOW_DEMO_LOGIN === '1' && !process.env.VERCEL)
}

/** Faqat lokal sinov uchun: Telegramsiz kirish. Productionda o‘chiq. */
export async function demoLogin(formData: FormData) {
  if (!(await demoAllowed())) redirect('/kirish')
  const name = String(formData.get('name') || 'Sinov foydalanuvchi').slice(0, 60)
  const phone = String(formData.get('phone') || '').replace(/[^\d+]/g, '') || null
  const next = safeNext(formData.get('next'))
  let user = phone ? await one<{ id: string }>(`select id from users where phone = $1`, [phone]) : null
  if (!user) {
    const id = newId()
    const isAdmin = Boolean(phone && adminPhones().includes(phone)) || (process.env.NODE_ENV !== 'production' && formData.get('admin') === 'on')
    await q(`insert into users (id, phone, name, is_admin) values ($1, $2, $3, $4)`, [id, phone, name, isAdmin])
    user = { id }
  }
  await setSessionCookie(user.id)
  redirect(next)
}
