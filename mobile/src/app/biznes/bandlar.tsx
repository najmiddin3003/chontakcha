import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { addDays, DAY_SHORT, dayLong, dayWord, hourLabel, isoWeekday, MONTHS, rangeLabel, shortName, tkDate } from '@shared/format'
import type { Json, SellerBooking } from '@shared/types'
import { go } from '@/lib/actions'
import { post, useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Avatar, Btn, Card, Empty, Grad, H3, HRow, Icon, List, Muted, Note, T, Tag } from '@/ui/core'
import { Gate, Screen, TopBack } from '@/ui/screen'
import { useSellerGate } from '@/ui/seller'
import { toast } from '@/ui/toast'

export default function SellerBookings() {
  const { token } = useStore()
  const gate = useSellerGate('/biznes/bandlar')
  const q = useApi('sellerBookings', token ? 'seller/bookings' : null)
  const today = tkDate()
  const [sel, setSel] = useState(today)
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i))
  const rows = q.data?.rows ?? []
  const pending = rows.filter((r) => r.status === 'pending' && r.day >= today)
  const ok = rows.filter((r) => r.status === 'confirmed' && r.day === sel)
  const [y, m] = today.split('-').map(Number)
  const lastM = Number(days[6].slice(5, 7))
  return (
    <Screen nav="seller" top={<TopBack fallback="/biznes" />} title="Bandlar" sub={`${MONTHS[m - 1]}${lastM !== m ? ` – ${MONTHS[lastM - 1]}` : ''} ${y}`} query={token ? q : undefined}>
      {gate ??
        (!q.data ? (
          <Gate q={q} />
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
              {days.map((d) => {
                const on = d === sel
                const n = rows.filter((r) => r.day === d && ['pending', 'confirmed'].includes(r.status)).length
                return (
                  <Pressable key={d} accessibilityRole="button" accessibilityLabel={`${dayLong(d)}, ${n} ta band`} accessibilityState={{ selected: on }} onPress={() => setSel(d)} style={{ width: 62, height: 70, borderRadius: 14, borderWidth: on ? 0 : 1, borderColor: C.line3, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    {on && <Grad style={StyleSheet.absoluteFill} />}
                    <T s={12.5} w={700} c={on ? 'rgba(255,255,255,0.85)' : C.muted}>
                      {DAY_SHORT[isoWeekday(d) - 1]}
                    </T>
                    <T s={20} w={800} c={on ? '#fff' : C.ink}>
                      {Number(d.slice(8))}
                    </T>
                    <HRow gap={2} style={{ height: 5 }}>
                      {Array.from({ length: Math.min(3, n) }, (_, i) => (
                        <View key={i} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: on ? '#fff' : C.mid }} />
                      ))}
                    </HRow>
                  </Pressable>
                )
              })}
            </ScrollView>
            <H3 mt={20} style={{ marginBottom: 12 }}>
              Yangi so‘rovlar · {pending.length}
            </H3>
            {pending.length ? (
              pending.map((r) => <Request key={r.id} r={r} reload={q.reload} />)
            ) : (
              <Card>
                <Muted center>Yangi so‘rov yo‘q</Muted>
              </Card>
            )}
            <H3 mt={24} style={{ marginBottom: 12 }}>
              {dayWord(sel)} tasdiqlangan · {ok.length}
            </H3>
            {ok.length ? (
              <List>
                {ok.map((r, i) => (
                  <HRow key={r.id} gap={14} style={{ paddingHorizontal: 16, paddingVertical: 11, minHeight: 60, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2 }}>
                    <T w={700} style={{ width: 48 }}>
                      {hourLabel(r.start_hour)}
                    </T>
                    <View style={{ flex: 1 }}>
                      <T s={15.5} w={700}>
                        {shortName(r.buyer)}
                      </T>
                      <Muted>
                        {r.title} · {r.hours} soat{r.room ? ` · ${r.room}` : ''}
                      </Muted>
                    </View>
                    <Tag tone="green" icon="check" label="Tasdiqlangan" />
                  </HRow>
                ))}
              </List>
            ) : (
              <Empty icon="cal" title="Bu kunga tasdiqlangan band yo‘q" />
            )}
          </>
        ))}
    </Screen>
  )
}

function Request({ r, reload }: { r: Json<SellerBooking>; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState<null | 'yes' | 'no' | 'chat'>(null)
  const decide = async (accept: boolean) => {
    setBusy(accept ? 'yes' : 'no')
    const x = await post(`seller/bookings/${r.id}/decide`, { accept })
    toast(x.ok ? (accept ? 'Tasdiqlandi — xaridorga xabar yuborildi' : 'Rad etildi') : x.error)
    await reload()
    setBusy(null)
  }
  const chat = async () => {
    setBusy('chat')
    const x = await post<{ id: string }>(`seller/bookings/${r.id}/chat`)
    setBusy(null)
    if (x.ok) go('/xabarlar/' + x.id)
    else toast(x.error)
  }
  return (
    <Card style={{ marginBottom: 12 }}>
      <HRow gap={12}>
        <Avatar person name={r.buyer} />
        <View style={{ flex: 1 }}>
          <T w={700}>{shortName(r.buyer)}</T>
          <Muted>
            {r.title} · {r.hours} soat{r.room ? ` · ${r.room}` : ''}
          </Muted>
        </View>
        <Tag tone="blue" label="Yangi" />
      </HRow>
      <HRow style={{ marginTop: 10 }}>
        <Icon name="cal" size={18} />
        <T w={700}>
          {dayWord(r.day)}, {dayLong(r.day)} · {rangeLabel(r.start_hour, r.hours)}
        </T>
      </HRow>
      {r.note ? (
        <Note tone="tint" icon="chat" style={{ marginTop: 10 }}>{`“${r.note}”`}</Note>
      ) : null}
      <HRow style={{ marginTop: 12 }}>
        <Btn kind="outline" sm grow label="Rad etish" busy={busy === 'no'} disabled={Boolean(busy)} onPress={() => decide(false)} />
        <Btn sm grow={1.4} icon="check" label="Tasdiqlash" busy={busy === 'yes'} disabled={Boolean(busy)} onPress={() => decide(true)} />
        <Btn kind="soft" sm icon="chat" a11y="Chat" busy={busy === 'chat'} disabled={Boolean(busy)} onPress={chat} />
      </HRow>
    </Card>
  )
}
