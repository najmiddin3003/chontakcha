import { useLocalSearchParams } from 'expo-router'
import { type ReactNode } from 'react'
import { View } from 'react-native'
import { categoryById } from '@shared/categories'
import { dateLong, freshness, km, money, ratingText } from '@shared/format'
import { hoursText, openState } from '@shared/hours'
import { call, go, needLogin, route, share } from '@/lib/actions'
import { useApi, type Api } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Fav, HScroll, RatingSummary, ReviewCard } from '@/ui/cards'
import { Avatar, Btn, Card, Grad, H1, H2, Icon, KV, LinkBtn, List, Muted, Note, Press, Rating, SecHead, T, Tag, Tile } from '@/ui/core'
import { Gallery, PromoCard, ReportButton, useOpenChat } from '@/ui/parts'
import { CBtn, Gate, Screen, TopBack } from '@/ui/screen'
import { toast } from '@/ui/toast'

export default function Listing() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const q = useApi('listing', `listings/${id}`)
  const chat = useOpenChat(`/e/${id}`)
  const d = q.data
  const l = d?.listing
  const b = d?.business
  return (
    <Screen
      nav={null}
      query={q}
      top={
        <TopBack>
          {d && l && b && (
            <>
              <CBtn white round icon="share" label="Ulashish" onPress={() => share(l.title, `${l.title} — ${money(l.price)} ${l.unit}`, d.url, { listingId: l.id, businessId: b.id })} />
              <Fav id={l.id} on={d.fav} large />
            </>
          )}
        </TopBack>
      }
      bar={
        d && l && b ? (
          <>
            {b.phone && !d.owner && <Btn kind="outline" icon="phone" a11y="Qo‘ng‘iroq qilish" onPress={() => call(b.phone!, b.id, l.id)} />}
            {d.owner ? (
              <Btn kind="soft" icon="pencil" label="Tahrirlash" grow href={`/biznes/elon/${l.id}`} />
            ) : (
              <Btn kind="soft" icon="chat" label="Chat" grow busy={chat.busy} onPress={() => (d.sample ? toast('Namuna e’lon — chat o‘chiq') : chat.open({ listingId: l.id }))} />
            )}
            {l.booking && !d.owner ? (
              <Btn icon="cal" label="Band qilish" grow={1.5} onPress={() => (d.sample ? toast('Namuna e’lon — band qilish o‘chiq') : needLogin(`/band/${l.id}`) || go(`/band/${l.id}`))} />
            ) : (
              <Btn icon="nav" label="Yo‘nalish" grow onPress={() => route(b.lat, b.lng, b.id, l.id)} />
            )}
          </>
        ) : null
      }
    >
      {d ? <Body d={d} /> : <Gate q={q} />}
    </Screen>
  )
}

function Body({ d }: { d: Api['listing'] }) {
  const { listing: l, business: b, offers, reviews } = d
  const { token } = useStore()
  const me = useApi('me', token ? 'me' : null).data?.me.id
  const me_ = offers.find((o) => o.id === l.id)
  const cat = categoryById(l.category)
  const fresh = freshness(l.price_checked_at)
  const open = openState(b)
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null
  return (
    <>
      {!d.visible && (
        <Note tone="amber" icon="eyeoff" style={{ marginBottom: 16 }}>
          Bu e’lon hozir xaridorlarga ko‘rinmaydi (qoralama, yashirilgan yoki obuna tugagan).
        </Note>
      )}
      <Gallery
        photos={l.photos || []}
        badges={
          <>
            {d.sample && <Tag tone="dark" label="Namuna" />}
            {l.delivery && <Tag tone="white" icon="truck" label="Yetkaziladi" />}
            {!l.available && <Tag tone="dark" label="Tugagan" />}
          </>
        }
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 16 }}>
        <Press href={`/qidiruv?k=${cat.id}`} hitSlop={8}>
          <T s={13} w={700} c={C.link}>
            {cat.name}
          </T>
        </Press>
        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
          <Icon name={fresh.stale ? 'clock' : 'checkc'} size={16} color={fresh.stale ? C.muted : C.green} />
          <T s={13} w={700} c={fresh.stale ? C.muted : C.green}>
            {fresh.text}
          </T>
        </View>
      </View>
      <H1 mt={8}>{l.title}</H1>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 8 }}>
        {avg != null && (
          <>
            <Rating value={avg} />
            <T s={14}>{reviews.length} ta izoh</T>
          </>
        )}
        {l.kind === 'product' && <Tag tone={l.available ? 'green' : ''} dot={l.available} label={l.available ? 'Mavjud' : 'Tugagan'} />}
        {l.condition && <Tag label={l.condition === 'used' ? 'Ishlatilgan' : 'Yangi'} />}
      </View>
      <T s={30} w={800} ls={-0.6} c={me_?.cheapest ? C.green : C.ink} mt={12}>
        {money(l.price)}
        <T s={16} w={600} c={C.muted}>{`  ${l.unit}`}</T>
      </T>
      {l.price_old && l.price_old > l.price ? (
        <T s={14} w={600} c={C.muted} mt={2}>
          <T s={14} w={600} c={C.muted} strike>
            {money(l.price_old)}
          </T>
          <T s={14} w={700} c={C.green}>{`  ↓ ${money(l.price_old - l.price)} so‘m arzonladi`}</T>
        </T>
      ) : null}
      <Best d={d} />

      <Press href={`/b/${b.id}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 14, marginTop: 16 }}>
        <Avatar name={b.name} color={b.color} uri={b.logo_url} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T s={15.5} w={800}>
            {b.name}
          </T>
          <Muted>
            {b.reviews > 0 ? `★ ${ratingText(b.rating)} (${b.reviews} ta izoh) · ` : ''}
            {km(b.dist)} · {b.address}
          </Muted>
          <T s={13} w={700} c={open.open ? C.green : C.muted} mt={3}>
            {open.label}
          </T>
        </View>
        <Icon name="chev" />
      </Press>

      {l.delivery && (
        <Card style={{ marginTop: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Tile icon="truck" tone="green" />
          <View style={{ flex: 1 }}>
            <T w={700}>
              Yetkazib berish bor{l.delivery_fee != null ? ` — ${l.delivery_fee > 0 ? money(l.delivery_fee) + ' so‘m' : 'bepul'}` : ''}
            </T>
            <Muted>{[l.delivery_eta, l.delivery_area, 'do‘kon o‘zi yetkazadi'].filter(Boolean).join(' · ')}</Muted>
          </View>
        </Card>
      )}
      {d.promo && (
        <View style={{ marginTop: 12 }}>
          <PromoCard promo={d.promo} />
        </View>
      )}
      {d.sample && <Note style={{ marginTop: 12 }}>Bu namuna e’lon — ilova qanday ishlashini ko‘rsatish uchun. Chat va band qilish o‘chiq.</Note>}

      {offers.length > 1 && (
        <Sec>
          <SecHead title="Shu mahsulot yaqin atrofda" sub={`${offers.length} ta do‘kon · narxlarni do‘konlar o‘zi yangilaydi`} />
          <List>
            {offers.map((o, i) => (
              <Press key={o.id} href={o.id === l.id ? undefined : `/e/${o.id}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2, backgroundColor: o.id === l.id ? C.tint : '#fff' }}>
                <Avatar name={o.biz_name} color={o.biz_color} uri={o.biz_logo} size="sm" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T w={800}>{o.biz_name}</T>
                  <Muted s={12.5} mt={1}>
                    {km(o.dist)} ·{' '}
                    <T s={12.5} w={o.openState.open ? 700 : 500} c={o.openState.open ? C.green : C.muted}>
                      {o.openState.open ? 'Ochiq' : 'Yopiq'}
                    </T>
                    {o.delivery ? ' · yetkazadi' : ''}
                  </Muted>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <T s={16} w={800} c={o.cheapest ? C.green : C.ink}>
                    {money(o.price)}
                  </T>
                  {o.id === l.id ? <Tag small tone="blue" label="Siz ko‘ryapsiz" /> : o.cheapest ? <Tag small tone="solidgreen" label="Eng arzon" /> : o.best ? <Tag small tone="blue" label="Eng foydali" /> : null}
                </View>
              </Press>
            ))}
          </List>
          <Btn kind="soft" block icon="map" label="Do‘konlarni xaritada ko‘rish" href={`/qidiruv?q=${encodeURIComponent(l.title)}&view=xarita`} style={{ marginTop: 12 }} />
        </Sec>
      )}

      <Sec>
        <H2 style={{ marginBottom: 12 }}>Tavsif</H2>
        <Card>
          <T c={l.description ? C.ink : C.muted} selectable>
            {l.description || 'Sotuvchi tavsif yozmagan.'}
          </T>
          <View style={{ marginTop: 8 }}>
            {l.condition && !(l.specs || []).some((s) => s.k.toLowerCase() === 'holati') && <KV k="Holati" v={l.condition === 'used' ? 'Ishlatilgan' : 'Yangi'} />}
            {(l.specs || []).map((s, i) => (
              <KV key={i} k={s.k} v={s.v} />
            ))}
            <KV k="Ish vaqti" v={hoursText(b)} last />
          </View>
        </Card>
      </Sec>

      <Sec>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <H2>Izohlar</H2>
          {!d.owner && !d.sample && <Btn kind="outline" sm icon="star" label="Baho qoldirish" onPress={() => needLogin(`/baho?l=${l.id}`) || go(`/baho?l=${l.id}`)} />}
        </View>
        {reviews.length ? (
          <>
            <RatingSummary ratings={reviews.map((r) => r.rating)} />
            <View style={{ marginTop: 12 }}>
              {reviews.slice(0, 3).map((r) => (
                <ReviewCard key={r.id} r={r} bizName={b.name} meId={me} />
              ))}
            </View>
            {reviews.length > 3 && <LinkBtn label={`Barcha ${reviews.length} ta izohni ko‘rish`} iconEnd="chev" href={`/b/${b.id}?tab=izohlar`} />}
          </>
        ) : (
          <Card>
            <T c={C.muted} center>
              Hali izoh yo‘q. Xarid qilgan bo‘lsangiz, birinchi bo‘lib baho qoldiring.
            </T>
          </Card>
        )}
      </Sec>

      {d.similar.length > 0 && (
        <Sec>
          <H2 style={{ marginBottom: 12 }}>O‘xshash takliflar</H2>
          <HScroll items={d.similar} />
        </Sec>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 24 }}>
        <Muted>
          E’lon: {dateLong(l.created_at)} · {l.views} marta ko‘rilgan
        </Muted>
        {!d.owner && <ReportButton listingId={l.id} />}
      </View>
    </>
  )
}

const Sec = ({ children }: { children: ReactNode }) => <View style={{ marginTop: 28 }}>{children}</View>

function Best({ d }: { d: Api['listing'] }) {
  const { listing: l, offers } = d
  const me = offers.find((o) => o.id === l.id)
  const cheap = offers[0]
  if (!me || offers.length < 2) return null
  const box = (bg: string, icon: 'trend' | 'thumb', ibg: string | null, title: string, tc: string, text: string, href?: string) => (
    <Press disabled={!href} href={href} style={{ flexDirection: 'row', gap: 12, backgroundColor: bg, borderRadius: 16, padding: 14, marginTop: 14 }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ibg || C.mid }}>
        {!ibg && <Grad style={{ position: 'absolute', inset: 0 }} />}
        <Icon name={icon} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <T w={700} c={tc}>
          {title}
        </T>
        <T s={13.5} c={C.ink2} mt={2}>
          {text}
        </T>
      </View>
    </Press>
  )
  if (me.cheapest) return box(C.greenTint, 'trend', C.green, 'Eng arzon narx', C.green, `Yaqin atrofdagi ${offers.length} ta do‘kon ichida eng arzoni.`)
  if (me.best) return box(C.tint, 'thumb', null, 'Eng foydali taklif', C.link, `${cheap.dist - me.dist > 0.2 ? `Eng arzonidan ${km(cheap.dist - me.dist)} yaqinroq — ` : 'Narx va masofa bo‘yicha eng yaxshisi — '}atigi ${money(me.price - cheap.price)} so‘m qimmat.`)
  if (cheap.price < l.price) return box(C.grey, 'trend', C.green, 'Yaqin atrofda arzonroq bor', C.ink, `${cheap.biz_name} — ${money(cheap.price)} so‘m · ${km(cheap.dist)}`, `/e/${cheap.id}`)
  return null
}
