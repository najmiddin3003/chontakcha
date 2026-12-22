import { refresh } from 'next/cache'

/** Server action ichida sahifani yangilaydi; mobil API’dan chaqirilganda yangilanadigan sahifa yo‘q — jim o‘tadi. */
export function softRefresh() {
  try {
    refresh()
  } catch {}
}
