'use server'
import { redirect } from 'next/navigation'
import { openChatCore, openChatWithBuyerCore, setConvBlock } from '@/lib/chat'
import { softRefresh } from '@/lib/refresh'
import { getUser } from '@/lib/session'

export async function openChat(listingId: string | null, businessId: string | null) {
  const u = await getUser()
  const back = listingId ? `/e/${listingId}` : `/b/${businessId}`
  if (!u) redirect('/kirish?next=' + encodeURIComponent(back))
  const r = await openChatCore(u.id, listingId, businessId)
  if (r.ok) redirect(`/xabarlar/${r.id}`)
  redirect(r.own ? '/xabarlar?rol=sotuvchi' : back)
}

/** Sotuvchi band qilgan xaridor bilan suhbatni ochadi. */
export async function openChatWithBuyer(bookingId: string) {
  const u = await getUser()
  if (!u) redirect('/kirish?next=/biznes/bandlar')
  const id = await openChatWithBuyerCore(u.id, bookingId)
  redirect(id ? `/xabarlar/${id}` : '/biznes/bandlar')
}

/** Suhbatdoshni bloklash yoki blokdan chiqarish. */
export async function blockChat(convId: string, on: boolean): Promise<{ ok: boolean; error?: string }> {
  const u = await getUser()
  if (!u) return { ok: false, error: 'Avval kiring' }
  const ok = await setConvBlock(convId, u.id, on)
  softRefresh()
  return ok ? { ok: true } : { ok: false, error: 'Suhbat topilmadi' }
}
