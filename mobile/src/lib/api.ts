import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Api as ServerApi } from '@shared/api-types'
import type { Json } from '@shared/types'
import { getState, setToken, useStore } from './store'

export const SITE = (process.env.EXPO_PUBLIC_API_URL || 'https://chontakcha-web.vercel.app').replace(/\/$/, '')

export type Api = { [K in keyof ServerApi]: Json<ServerApi[K]> }
/** Rasm manzili: '/sample/a.jpg' → 'https://…/sample/a.jpg' */
export const src = (u: string) => (u.startsWith('/') ? SITE + u : u)

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

function headers(): Record<string, string> {
  const { token, area, loc } = getState()
  return {
    ...(token ? { authorization: `Bearer ${token}` } : {}),
    'x-ch-area': area,
    ...(loc ? { 'x-ch-loc': `${loc.lat.toFixed(5)},${loc.lng.toFixed(5)}` } : {}),
  }
}

async function request<T>(path: string, init: RequestInit = {}, timeout = 20000): Promise<T> {
  const token = getState().token
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), timeout)
  let res: Response
  try {
    res = await fetch(SITE + path, { ...init, headers: { ...headers(), ...(init.headers as Record<string, string>) }, signal: ctl.signal })
  } catch {
    throw new ApiError(0, 'Internet aloqasini tekshirib, qayta urinib ko‘ring')
  } finally {
    clearTimeout(t)
  }
  const j = await res.json().catch(() => null)
  if (res.status === 401 && token && token === getState().token) {
    // Sessiya boshqa joydan yopilgan yoki muddati tugagan.
    clearCache()
    await setToken(null)
  }
  if (!res.ok) throw new ApiError(res.status, j?.error || 'Serverda xatolik. Birozdan keyin urinib ko‘ring.')
  return j as T
}

export const get = <T>(path: string) => request<T>('/api/v1/' + path)

export type Result = { ok: boolean; error?: string; id?: string }
/** Amal bajaradi. Xatoni ham `{ ok: false, error }` qilib qaytaradi, shuning uchun try/catch shart emas. */
export async function post<T extends object = Result>(path: string, body: object = {}): Promise<(T & { ok: true }) | { ok: false; error: string; field?: string }> {
  try {
    const r = await request<any>('/api/v1/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    if (r && r.ok === false) return { ...r, error: r.error || 'Xatolik' }
    if (path !== 'track') markStale()
    return { ok: true, ...r }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Xatolik' }
  }
}

export async function uploadForm(form: FormData): Promise<string> {
  const j = await request<{ url?: string; error?: string }>('/api/upload', { method: 'POST', body: form }, 60000)
  if (!j?.url) throw new Error(j?.error || 'Rasm yuklanmadi, qayta urinib ko‘ring')
  return j.url
}

// ——— O‘qish: ekran qayta ochilganda avval eski ma’lumot ko‘rinadi, orqa fonda yangilanadi ———
const cache = new Map<string, { data: unknown; at: number }>()
const FRESH = 15000
const listeners = new Set<() => void>()
export const markStale = () => {
  cache.forEach((v) => (v.at = 0))
  listeners.forEach((f) => f())
}
/** Biror amal bajarilgach chaqiriladi (masalan, pastdagi sonlarni yangilash uchun). */
export const onStale = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}
export const clearCache = () => cache.clear()

export type Query<T> = { data: T | undefined; error: ApiError | null; loading: boolean; reload: () => Promise<void> }

/** `path` null bo‘lsa so‘rov yuborilmaydi (masalan, kirmagan foydalanuvchi). */
export function useApi<K extends keyof Api>(_kind: K, path: string | null): Query<Api[K]> {
  type T = Api[K]
  const { token, area, loc } = useStore()
  const key = path === null ? null : [path, token ?? '', area, loc?.lat ?? '', loc?.lng ?? ''].join('|')
  const [, bump] = useState(0)
  const [err, setErr] = useState<{ key: string; e: ApiError } | null>(null)
  const alive = useRef(true)
  const keyRef = useRef(key)

  const load = useCallback(
    async (force: boolean) => {
      if (key === null || path === null) return
      const hit = cache.get(key)
      if (!force && hit && Date.now() - hit.at < FRESH) return
      try {
        const data = await get<T>(path)
        if (cache.size > 80) cache.delete(cache.keys().next().value!)
        cache.set(key, { data, at: Date.now() })
        if (alive.current && keyRef.current === key) setErr(null)
      } catch (e) {
        if (alive.current && keyRef.current === key) setErr({ key, e: e as ApiError })
      }
      if (alive.current) bump((n) => n + 1)
    },
    [key, path],
  )

  useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])
  useFocusEffect(
    useCallback(() => {
      keyRef.current = key
      load(false)
    }, [key, load]),
  )

  const data = key === null ? undefined : (cache.get(key)?.data as T | undefined)
  const error = err && err.key === key ? err.e : null
  return {
    data,
    error,
    loading: key !== null && data === undefined && !error,
    reload: useCallback(() => load(true), [load]),
  }
}
