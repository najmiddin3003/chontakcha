// Sayt va mobil ilova birga ishlatadigan turlar. Bu faylda server kodi (baza, cookies) import qilinmaydi.
import type { OpenState } from './hours'

export type Card = {
  id: string
  title: string
  norm_title: string
  kind: 'product' | 'service'
  category: string
  condition: string | null
  price: number
  price_old: number | null
  unit: string
  photo: string | null
  available: boolean
  delivery: boolean
  delivery_fee: number | null
  booking: boolean
  is_sample: boolean
  created_at: Date
  price_checked_at: Date
  biz_id: string
  biz_name: string
  biz_color: string
  biz_logo: string | null
  address: string
  lat: number
  lng: number
  open_time: string
  close_time: string
  days: string
  dist: number
  gcount: number
  gmin: number
  cheapest: boolean
  best: boolean
  fav: boolean
  rating: number | null
  reviews: number
  openState: OpenState
}

export type BizCard = {
  id: string
  name: string
  category: string
  color: string
  logo_url: string | null
  address: string
  lat: number
  lng: number
  open_time: string
  close_time: string
  days: string
  delivery: boolean
  is_sample: boolean
  dist: number
  rating: number | null
  reviews: number
  listings: number
  followers: number
  following: boolean
  openState: OpenState
}

export type ListingFull = {
  id: string
  business_id: string
  kind: 'product' | 'service'
  title: string
  norm_title: string
  category: string
  condition: string | null
  price: number
  price_old: number | null
  unit: string
  description: string
  specs: { k: string; v: string }[]
  photos: string[]
  available: boolean
  delivery: boolean
  delivery_fee: number | null
  delivery_eta: string | null
  delivery_area: string | null
  booking: boolean
  booking_cfg: { start: number; end: number; rooms: string[] } | null
  status: string
  is_sample: boolean
  views: number
  price_checked_at: Date
  created_at: Date
  updated_at: Date
}

export type BusinessFull = {
  id: string
  owner_id: string | null
  name: string
  category: string
  phone: string | null
  address: string
  area: string
  lat: number
  lng: number
  open_time: string
  close_time: string
  days: string
  about: string
  logo_url: string | null
  color: string
  delivery: boolean
  delivery_fee: number | null
  delivery_eta: string | null
  delivery_area: string | null
  is_sample: boolean
  status: string
  sub_until: Date | null
  auto_renew: boolean
  pay_method: string | null
  created_at: Date
}

export type Counts = { msgs: number; notifs: number; bk: number; bizId: string | null }
export type Promo = { body: string; until: string | null }
export type Review = {
  id: string
  user_id: string
  rating: number
  body: string
  tags: string[]
  reply: string | null
  created_at: Date
  name: string
  photo_url?: string | null
  l_title?: string | null
}
export type ConvRow = {
  id: string
  role: 'buyer' | 'seller'
  biz_name: string
  biz_color: string
  biz_logo: string | null
  buyer_name: string
  l_title: string | null
  last_text: string
  last_at: Date
  unread: number
}
export type Msg = { id: number; from_seller: boolean; body: string; created_at: Date; listing_id: string | null }
export type NotifRow = { id: number; type: string; title: string; body: string; link: string | null; read: boolean; created_at: Date }
export type MyBooking = {
  id: string; day: string; start_hour: number; hours: number; room: string | null; price: number; status: string; note: string
  listing_id: string; title: string; unit: string; business_id: string; biz_name: string; biz_color: string; biz_logo: string | null
  lat: number; lng: number; reviewed: boolean; is_sample: boolean
}
export type SellerBooking = { id: string; day: string; start_hour: number; hours: number; room: string | null; note: string; status: string; title: string; buyer: string; created_at: Date }
export type SellerListing = { id: string; title: string; price: number; unit: string; photo: string | null; status: string; available: boolean; views: number; saves: number; price_checked_at: Date; created_at: Date; kind: string }
export type SellerReview = { id: string; rating: number; body: string; tags: string[]; reply: string | null; created_at: Date; name: string; title: string | null }
export type PromoRow = { id: string; body: string; until: string | null; reach: number; created_at: Date; title: string | null; photo: string | null }
export type BookingDay = { key: string; top: string; num: number; busy: Record<string, number[]> }

export type SubState = 'sample' | 'trial' | 'active' | 'grace' | 'expired' | 'none'
export type SubInfo = {
  state: SubState
  daysLeft: number
  until: Date | null
  graceUntil: Date | null
  visible: boolean
  title: string
  text: string
  paid: boolean
}

/** JSON orqali o‘tganda sana satrga aylanadi. */
export type Json<T> = T extends Date ? string : T extends (infer U)[] ? Json<U>[] : T extends object ? { [K in keyof T]: Json<T[K]> } : T
