import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { dayLong, dayWord, km, money, rangeLabel, tk, tkDate } from '@shared/format'
import { areaById, haversineKm } from '@shared/geo'
import type { Json, MyBooking } from '@shared/types'
import { confirm, route } from '@/lib/actions'
import { post, useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Avatar, Btn, Card, Empty, HRow, Icon, ListTitle, Muted, Note, Press, T, Tag, type IconName, type TagTone } from '@/ui/core'
import { Tabs } from '@/ui/form'
import { useOpenChat } from '@/ui/parts'
import { Gate, LoginNeeded, Screen, TopBack } from '@/ui/screen'
import { toast } from '@/ui/toast'

type B = Json<MyBooking>
const STATUS: Record<string, [string, TagTone]> = { pending: ['Kutilmoqda', 'amber'], confirmed: ['Tasdiqlangan', 'green'], rejected: ['Rad etilgan', 'red'], cancelled: ['Bekor qilingan', ''], done: ['Yakunlangan', ''] }

export default function MyBookings() {
  const { token } = useStore()
  const [tab, setTab] = useState<'kelgusi' | 'otgan'>('kelgusi')
  const q = useApi('bookings', token ? 'bookings' : null)
  const rows = q.data?.rows ?? []
  const today = tkDate()
  const nowH = tk().getUTCHours()
  const future = (r: B) => r.day > today || (r.day === today && r.start_hour + r.hours > nowH)
  const upcoming = rows.filter((r) => future(r) && ['pending', 'confirmed'].includes(r.status)).reverse()
  const past = rows.filter((r) => !upcoming.includes(r))
  const toReview = past.filter((r) => ['confirmed', 'done'].includes(r.status) && !r.reviewed && !r.is_sample).slice(0, 3)
  const list = tab === 'otgan' ? past : upcoming
  return (
    <Screen top={<TopBack fallback="/profil" />} title="Bandlarim" query={token ? q : undefined}>
      {!token ? (
        <LoginNeeded next="/bandlarim" icon="cal" text="Band qilgan xizmatlaringizni ko‘rish uchun kiring." />
      ) : !q.data ? (
        <Gate q={q} />
      ) : (
        <>
          <Tabs items={[{ value: 'kelgusi', label: 'Kelgusi', n: upcoming.length }, { value: 'otgan', label: 'O‘tgan', n: past.length }]} value={tab} onChange={setTab} />
          {list.length ? list.map((r) => <BookingCard key={r.id} r={r} onChange={q.reload} live={upcoming.includes(r)} soon={r.day === today && r.start_hour - nowH < 2} />) : <Empty icon="cal" title={tab === 'otgan' ? 'O‘tgan band yo‘q' : 'Kelgusi band yo‘q'} text="Xizmatlarni (game club, avtomoyka, usta…) oldindan band qilsangiz, shu yerda ko‘rinadi." action={<Btn label="Xizmatlarni ko‘rish" href="/qidiruv?tur=xizmat" />} />}
          {toReview.length > 0 && tab === 'kelgusi' && (
            <>
              <ListTitle>Baho kutayotganlar</ListTitle>
              {toReview.map((r) => (
                <Card key={r.id} style={{ marginBottom: 12 }}>
                  <HRow gap={12}>
                    <Avatar name={r.biz_name} color={r.biz_color} uri={r.biz_logo} />
                    <View style={{ flex: 1 }}>
                      <T w={700}>{r.title}</T>
                      <Muted>
                        {r.biz_name} · {dayLong(r.day)} · yakunlangan
                      </Muted>
                    </View>
                  </HRow>
                  <Btn kind="soft" sm block icon="star" label="Baho qoldirish" href={`/baho?l=${r.listing_id}&bk=${r.id}`} style={{ marginTop: 12 }} />
                </Card>
              ))}
            </>
          )}
          <Note style={{ marginTop: 16 }}>Band 2 soatdan kam qolganda bekor qilinsa, sotuvchiga xabar boradi.</Note>
        </>
      )}
    </Screen>
  )
}

const Line = ({ icon, children }: { icon: IconName; children: ReactNode }) => (
  <HRow gap={10}>
    <Icon name={icon} size={18} color={C.mid} />
    <T s={14} grow>
      {children}
    </T>
  </HRow>
)

function BookingCard({ r, live, soon, onChange }: { r: B; live: boolean; soon: boolean; onChange: () => void }) {
  const { area, loc } = useStore()
  const [busy, setBusy] = useState(false)
  const chat = useOpenChat('/bandlarim')
  const [label, tone] = STATUS[r.status] || [r.status, '']
  const me = loc || areaById(area)
  return (
    <Card style={{ marginBottom: 12 }}>
      <HRow gap={12}>
        <Avatar name={r.biz_name} color={r.biz_color} uri={r.biz_logo} />
        <Press href={`/e/${r.listing_id}`} style={{ flex: 1 }}>
          <T w={700}>{r.biz_name}</T>
          <Muted numberOfLines={1}>
            {r.title} · {r.hours} soat
          </Muted>
        </Press>
        <Tag tone={tone} icon={r.status === 'confirmed' ? 'check' : r.status === 'pending' ? 'clock' : r.status === 'done' ? 'check' : 'x'} label={label} />
      </HRow>
      <View style={{ backgroundColor: C.bg, borderRadius: 14, padding: 12, marginTop: 12, gap: 8 }}>
        <Line icon="cal">
          {dayWord(r.day)}, {dayLong(r.day)} · {rangeLabel(r.start_hour, r.hours)}
        </Line>
        <Line icon="pin">
          {km(haversineKm(me.lat, me.lng, r.lat, r.lng))}
          {r.room ? ` · ${r.room}` : ''}
        </Line>
        <Line icon="wallet">
          {money(r.price)} so‘m{r.unit.includes('dan') ? 'dan' : ''} · joyida to‘lanadi
        </Line>
        {r.note ? <Line icon="chat">“{r.note}”</Line> : null}
      </View>
      {live && (
        <HRow gap={10} style={{ marginTop: 12 }}>
          <Btn
            kind="outline"
            sm
            grow
            label="Bekor qilish"
            busy={busy}
            onPress={() =>
              confirm('Band bekor qilinsinmi?', soon ? 'Bandga 2 soatdan kam qoldi. Sotuvchiga xabar boradi.' : '', 'Ha, bekor qilish', async () => {
                setBusy(true)
                const x = await post(`bookings/${r.id}/cancel`)
                setBusy(false)
                toast(x.ok ? 'Band bekor qilindi' : x.error)
                onChange()
              })
            }
          />
          {r.status === 'confirmed' ? <Btn sm grow icon="nav" label="Yo‘nalish" onPress={() => route(r.lat, r.lng, r.business_id, r.listing_id)} /> : !r.is_sample ? <Btn kind="soft" sm grow icon="chat" label="Chat" busy={chat.busy} onPress={() => chat.open({ listingId: r.listing_id })} /> : null}
        </HRow>
      )}
    </Card>
  )
}
