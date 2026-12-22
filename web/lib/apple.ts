// Apple bilan kirish (iPhone ilovasi uchun App Store talabi) va hisob o‘chirilganda ruxsatni bekor qilish.
import { createRemoteJWKSet, importPKCS8, jwtVerify, SignJWT } from 'jose'
import { one, q } from './db'
import { newId } from './ids'

const APPLE = 'https://appleid.apple.com'
let keys: ReturnType<typeof createRemoteJWKSet> | null = null

export const appleClientId = () => process.env.APPLE_BUNDLE_ID || ''
export const appleEnabled = () => Boolean(appleClientId())

async function clientSecret(): Promise<string | null> {
  const { APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY } = process.env
  if (!APPLE_TEAM_ID || !APPLE_KEY_ID || !APPLE_PRIVATE_KEY) return null
  const key = await importPKCS8(APPLE_PRIVATE_KEY.replace(/\\n/g, '\n'), 'ES256')
  return new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: APPLE_KEY_ID }).setIssuer(APPLE_TEAM_ID).setSubject(appleClientId()).setAudience(APPLE).setIssuedAt().setExpirationTime('5m').sign(key)
}

async function applePost(path: string, body: Record<string, string>): Promise<{ refresh_token?: string } | null> {
  try {
    const secret = await clientSecret()
    if (!secret) return null
    const r = await fetch(APPLE + path, {
      method: 'POST',
      body: new URLSearchParams({ ...body, client_id: appleClientId(), client_secret: secret }),
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) console.error('apple', path, r.status)
    return r.ok ? await r.json().catch(() => ({})) : null
  } catch (e) {
    console.error('apple', path, e)
    return null
  }
}

export async function revokeApple(refresh: string) {
  await applePost('/auth/revoke', { token: refresh, token_type_hint: 'refresh_token' })
}

/** Ilovadan kelgan Apple tokenini tekshiradi va foydalanuvchini topadi (yoki yaratadi). */
export async function appleLogin(input: { identityToken: string; code?: string; name?: string }): Promise<string | null> {
  keys ??= createRemoteJWKSet(new URL(APPLE + '/auth/keys'))
  let sub: string | undefined
  try {
    sub = (await jwtVerify(String(input.identityToken), keys, { issuer: APPLE, audience: appleClientId() })).payload.sub
  } catch {
    return null
  }
  if (!sub) return null
  const u = await one<{ id: string; blocked: boolean }>(
    `insert into users (id, apple_sub, name, last_seen) values ($1, $2, $3, now())
     on conflict (apple_sub) where apple_sub is not null do update set last_seen = now() returning id, blocked`,
    [newId(), sub, String(input.name || '').replace(/\s+/g, ' ').trim().slice(0, 60)],
  )
  if (!u || u.blocked) return null
  if (input.code) {
    const t = await applePost('/auth/token', { grant_type: 'authorization_code', code: String(input.code) })
    if (t?.refresh_token) await q(`update users set apple_refresh = $2 where id = $1`, [u.id, t.refresh_token])
  }
  return u.id
}
