// Mobil API javoblari. Ilova shu turlarni to‘g‘ridan-to‘g‘ri import qiladi (server kodisiz).
import type { BizCard, BookingDay, Card, ConvRow, Counts, Msg, MyBooking, NotifRow, Promo, PromoRow, Review, SellerBooking, SellerListing, SellerReview, SubInfo } from './types'
import type { BusinessInput, ListingInput } from './seller-types'

export type NotifyPrefs = { price?: boolean; messages?: boolean; bookings?: boolean; follows?: boolean }
export type Me = { id: string; name: string; phone: string | null; area: string; notify: NotifyPrefs; hasTelegram: boolean }
export type PublicListing = {
  id: string; kind: 'product' | 'service'; title: string; category: string; condition: string | null; price: number; price_old: number | null; unit: string
  description: string; specs: { k: string; v: string }[]; photos: string[]; available: boolean
  delivery: boolean; delivery_fee: number | null; delivery_eta: string | null; delivery_area: string | null
  booking: boolean; views: number; price_checked_at: Date; created_at: Date
}
export type PublicBusiness = {
  id: string; name: string; category: string; phone: string | null; address: string; area: string; lat: number; lng: number
  open_time: string; close_time: string; days: string; about: string; logo_url: string | null; color: string
  delivery: boolean; delivery_fee: number | null; delivery_eta: string | null; delivery_area: string | null
  is_sample: boolean; created_at: Date; dist: number; rating: number | null; reviews: number
}
export type SellerBiz = { id: string; name: string; address: string; phone: string | null; color: string; logo_url: string | null; delivery: boolean; delivery_fee: number | null; delivery_eta: string | null; delivery_area: string | null; open_time: string; close_time: string; days: string }

export type Api = {
  config: { apple: boolean; review: boolean; telegram: boolean }
  home: { cheap: Card[]; near: Card[]; businesses: BizCard[]; counts: Counts | null }
  search: { items: Card[]; businesses: BizCard[]; total: number }
  map: { items: Card[] }
  listing: { listing: PublicListing; business: PublicBusiness; visible: boolean; owner: boolean; sample: boolean; fav: boolean; offers: Card[]; similar: Card[]; reviews: Review[]; promo: Promo | null; url: string }
  business: { business: PublicBusiness; owner: boolean; items: Card[]; reviews: Review[]; promo: Promo | null; followers: number; following: boolean; url: string }
  saved: { items: Card[]; businesses: BizCard[] }
  me: { me: Me; counts: Counts; stats: { saved: number; bookings: number; pending: number; follows: number } }
  counts: Counts
  chats: { rows: ConvRow[]; hasBiz: boolean }
  chat: {
    role: 'buyer' | 'seller'; title: string; name: string; color: string; logo: string | null; online: { open: boolean; label: string } | null
    business_id: string; phone: string | null; lat: number; lng: number; blocked: null | 'me' | 'them'
    listing: { id: string; title: string; photo: string | null; price: number | null; unit: string | null } | null
    messages: Msg[]
  }
  messages: { messages: Msg[]; blocked: null | 'me' | 'them' }
  notifications: { rows: NotifRow[] }
  bookings: { rows: MyBooking[] }
  slots: { title: string; photo: string | null; biz_name: string; price: number; unit: string; start: number; end: number; rooms: string[]; days: BookingDay[]; today: string; nowHour: number; blocked: null | 'own' | 'sample' }
  reviewTarget: { name: string; userName: string; listings: { id: string; title: string }[]; initialListing: string; existing: { rating: number; tags: string[]; body: string } | null; blocked: null | 'own' | 'sample' }
  panel: null | {
    biz: SellerBiz; sub: SubInfo; counts: Counts
    stats: { views: number; calls: number; routes: number; chats: number; prev: { views: number; calls: number; routes: number; chats: number }; days: { day: string; views: number }[] }
    top: { id: string; title: string; photo: string | null; views: number; saves: number }[]
    todo: { bookings: number; reviews: number; msgs: number; active: number; stale: number; oldest: Date | null }
  }
  sellerListings: { rows: SellerListing[] }
  sellerListing: { input: ListingInput; biz: SellerBiz }
  sellerBookings: { rows: SellerBooking[] }
  sellerReviews: { rows: SellerReview[] }
  sellerPromos: { rows: PromoRow[]; followers: number }
  sellerBusiness: { biz: BusinessInput } | null
  similar: { n: number; min: number; max: number }
}
