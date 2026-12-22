import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { hourLabel, rangeLabel } from '@shared/format'
import { replace } from '@/lib/actions'
import { post, useApi, type Api } from '@/lib/api'
import { askPush } from '@/lib/push'
import { useStore } from '@/lib/store'
import { C, MAX_W } from '@/lib/theme'
import { Btn, Card, Grad, H3, HRow, Muted, Note, Pic, Price, T, Tag } from '@/ui/core'
import { Err, Hint, Input, Label, Select, Stepper } from '@/ui/form'
import { Gate, LoginNeeded, Screen, TopBack } from '@/ui/screen'
import { toast } from '@/ui/toast'

export default function Book() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { token } = useStore()
  const q = useApi('slots', token ? `listings/${id}/slots` : null)
  const top = <TopBack fallback={`/e/${id}`} />
  if (!token)
    return (
      <Screen nav={null} top={top} title="Band qilish">
        <LoginNeeded next={`/band/${id}`} icon="cal" text="Band qilish uchun Telegram orqali kiring." />
      </Screen>
    )
  if (!q.data || q.data.blocked)
    return (
      <Screen nav={null} top={top} title="Band qilish">
        {q.data ? (
          <>
            <Info id={id} d={q.data} />
            <Note tone="amber" style={{ marginTop: 16 }}>
              {q.data.blocked === 'own' ? 'O‘z xizmatingizni band qila olmaysiz.' : 'Bu namuna e’lon — band qilish o‘chiq.'}
            </Note>
          </>
        ) : (
          <Gate q={q} />
        )}
      </Screen>
    )
  return <Form id={id} d={q.data} reload={q.reload} />
}

const Info = ({ id, d }: { id: string; d: Api['slots'] }) => (
  <Card href={`/e/${id}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
    {d.photo && <Pic uri={d.photo} style={{ width: 72, height: 72, borderRadius: 14 }} />}
    <View style={{ flex: 1 }}>
      <T w={700}>{d.title}</T>
      <Muted>{d.biz_name}</Muted>
      <Price value={d.price} unit={d.unit} s={17} small={14} />
    </View>
  </Card>
)

function Form({ id, d, reload }: { id: string; d: Api['slots']; reload: () => void }) {
  const { days, start, end, rooms, price, unit, today, nowHour } = d
  const { width } = useWindowDimensions()
  const [day, setDay] = useState(days[0]?.key || today)
  const [room, setRoom] = useState(rooms[0] || '')
  const [hour, setHour] = useState<number | null>(null)
  const [hours, setHours] = useState(1)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const cur = days.find((x) => x.key === day) || days[0]
  const taken = new Set(cur?.busy[room || ''] || [])
  const slots = Array.from({ length: Math.max(0, end - start) }, (_, i) => start + i)
  const free = (h: number, len = hours) => {
    if (day === today && h <= nowHour) return false
    for (let x = h; x < h + len; x++) if (x >= end || taken.has(x)) return false
    return true
  }
  const total = unit.includes('/soat') ? price * hours : price
  const bad = hour != null && !free(hour)
  const w = Math.floor((Math.min(width, MAX_W) - 32 - 24) / 4)
  const submit = async () => {
    if (hour == null) return
    setBusy(true)
    const r = await post('bookings/create', { listingId: id, day, start: hour, hours, room: room || null, note })
    setBusy(false)
    if (!r.ok) {
      toast(r.error)
      reload()
      return
    }
    toast('So‘rov yuborildi — sotuvchi tasdiqlashini kuting')
    replace('/bandlarim')
    askPush()
  }
  return (
    <Screen
      nav={null}
      top={<TopBack fallback={`/e/${id}`} />}
      title="Band qilish"
      bar={
        <>
          <View style={{ flex: 1 }}>
            <T s={13} c={C.ink2}>
              {hour != null ? `${cur?.top} · ${rangeLabel(hour, hours)}` : 'Vaqtni tanlang'}
            </T>
            <Price value={total} unit={`so‘m${unit.includes('dan') ? 'dan' : ''}`} s={19} small={13} />
          </View>
          <Btn label="Band qilish" busy={busy} disabled={hour == null || bad} onPress={submit} style={{ paddingHorizontal: 24 }} />
        </>
      }
    >
      <Info id={id} d={d} />
      <H3 mt={20}>Sana</H3>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginTop: 10, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {days.map((x) => {
          const on = x.key === day
          return (
            <Pressable key={x.key} accessibilityRole="button" accessibilityLabel={`${x.top}, ${x.num}`} accessibilityState={{ selected: on }} onPress={() => (setDay(x.key), setHour(null))} style={{ width: 62, height: 70, borderRadius: 14, borderWidth: on ? 0 : 1, borderColor: C.line3, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {on && <Grad style={StyleSheet.absoluteFill} />}
              <T s={12.5} w={700} c={on ? 'rgba(255,255,255,0.85)' : C.muted}>
                {x.top}
              </T>
              <T s={20} w={800} c={on ? '#fff' : C.ink}>
                {x.num}
              </T>
            </Pressable>
          )
        })}
      </ScrollView>
      <HRow between style={{ marginTop: 20 }}>
        <H3>Vaqt</H3>
        <HRow>
          <Tag small label="Bo‘sh" style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: C.line3 }} />
          <Tag small label="Band" strike />
        </HRow>
      </HRow>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        {slots.map((h) => {
          const ok = free(h, 1)
          const on = hour === h
          return (
            <Pressable key={h} disabled={!ok} accessibilityRole="button" accessibilityLabel={`${hourLabel(h)}${ok ? '' : ', band'}`} accessibilityState={{ selected: on, disabled: !ok }} onPress={() => setHour(h)} style={{ width: w, height: 46, borderRadius: 12, borderWidth: on ? 0 : 1, borderColor: ok ? C.line3 : C.grey, backgroundColor: ok ? '#fff' : C.grey, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {on && <Grad style={StyleSheet.absoluteFill} />}
              <T w={800} strike={!ok} c={on ? '#fff' : ok ? C.ink : '#a8b0c0'}>
                {hourLabel(h)}
              </T>
            </Pressable>
          )
        })}
      </View>
      {!slots.some((h) => free(h, 1)) && <Hint>Bu kunda bo‘sh vaqt qolmagan — boshqa kunni tanlang.</Hint>}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
        <View style={{ flex: 1 }}>
          <H3 style={{ marginBottom: 10 }}>Davomiyligi</H3>
          <Stepper value={hours} label={`${hours} soat`} min={1} max={6} onChange={setHours} />
        </View>
        {rooms.length > 0 && (
          <View style={{ flex: 1 }}>
            <H3 style={{ marginBottom: 10 }}>Joy</H3>
            <Select title="Joy" value={room} options={rooms.map((r) => ({ value: r, label: r }))} onChange={(r) => (setRoom(r), setHour(null))} />
          </View>
        )}
      </View>
      <Err>{bad ? 'Tanlangan davomiylik bo‘sh vaqtga sig‘maydi.' : null}</Err>
      <Label opt="ixtiyoriy">Izoh</Label>
      <Input area minH={80} value={note} onChangeText={setNote} maxLength={300} placeholder="Masalan: 2 ta joystik kerak" />
      <Note tone="tint" style={{ marginTop: 16 }}>
        Sotuvchi tasdiqlagach, bildirishnoma keladi. To‘lov joyida, bekor qilish bepul.
      </Note>
    </Screen>
  )
}
