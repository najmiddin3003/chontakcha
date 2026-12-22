import { type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { BUSINESS_TYPES } from '@shared/categories'
import { dateLong } from '@shared/format'
import { AREAS, areaById } from '@shared/geo'
import type { BusinessInput } from '@shared/seller-types'
import type { Json, SubInfo } from '@shared/types'
import { position } from '@/lib/actions'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Btn, Empty, Grad, LinkBtn, Muted, Pic, Press, T } from './core'
import { Hint, Input, Label, Select } from './form'
import { MapView } from './map'
import { AddTile, usePhotoPicker } from './photos'
import { LoginNeeded } from './screen'

/** Obuna holati ilovada narxsiz ko‘rsatiladi: to‘lov saytda va administrator orqali (do‘kon qoidalari). */
export function subText(s: Json<SubInfo>): { title: string; text: string; tone: '' | 'amber' | 'red' } {
  const until = s.until ? dateLong(s.until) : ''
  if (s.state === 'trial') return { title: s.title, text: `${until}gacha`, tone: '' }
  if (s.state === 'active') return { title: s.title, text: `${until}gacha faol`, tone: '' }
  if (s.state === 'grace') return { title: s.title, text: `${s.graceUntil ? dateLong(s.graceUntil) : ''}dan keyin e’lonlaringiz qidiruvda ko‘rinmay qoladi.`, tone: 'amber' }
  if (s.state === 'sample') return { title: s.title, text: '', tone: '' }
  return { title: s.title, text: 'E’lonlaringiz hozir xaridorlarga ko‘rinmayapti.', tone: 'red' }
}

/** Sotuvchi sahifalari uchun: kirmagan yoki biznesi yo‘q foydalanuvchiga tushuntirish. */
export function useSellerGate(next: string): ReactNode {
  const { token } = useStore()
  return token ? null : <LoginNeeded next={next} icon="store" text="Biznesingizni boshqarish uchun Telegram orqali kiring." />
}
export const NoBiz = () => <Empty icon="store" title="Hali biznesingiz yo‘q" text="Birinchi e’lonni joylang — biznes sahifangiz shu bilan ochiladi." action={<Btn label="E’lon berish" href="/biznes/elon/yangi" />} />

const DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']
/** '900' → '09:00', '21.30' → '21:30' */
export function fixTime(s: string): string {
  const d = s.replace(/\D/g, '')
  const h = Number(d.length > 2 ? d.slice(0, -2) : d)
  const m = d.length > 2 ? Number(d.slice(-2)) : 0
  return d && h < 24 && m < 60 ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` : s
}
export const fullPhone = (p: string) => (p ? '+998' + p.replace(/\D/g, '').slice(-9) : '')
export const localPhone = (p: string | null) => (p || '').replace(/^\+998/, '')

export function bizError(b: BusinessInput): string | null {
  if (b.name.trim().length < 2) return 'Biznes nomini yozing'
  if (b.phone && b.phone.replace(/\D/g, '').length < 9) return 'Telefon raqami to‘liq emas'
  if (b.address.trim().length < 3) return 'Manzilni yozing'
  if (!b.days) return 'Kamida bitta ish kunini belgilang'
  if (![b.open_time, b.close_time].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return 'Ish vaqtini to‘g‘ri yozing: 09:00'
  return null
}

/** Biznes ma’lumotlari maydonlari — yangi e’lon va “Biznes ma’lumotlari” sahifalari uchun umumiy. */
export function BizFields({ b, set }: { b: BusinessInput; set: (p: Partial<BusinessInput>) => void }) {
  const pic = usePhotoPicker({ kind: 'b', max: 512, onUrl: (logo_url) => set({ logo_url }) })
  const types = BUSINESS_TYPES.includes(b.category) ? BUSINESS_TYPES : [b.category, ...BUSINESS_TYPES]
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        {b.logo_url ? (
          <Press onPress={pic.pick} accessibilityLabel="Logoni almashtirish">
            <Pic uri={b.logo_url} style={{ width: 84, height: 84, borderRadius: 16 }} />
          </Press>
        ) : (
          <AddTile size={84} label="Logo" busy={pic.busy > 0} onPress={pic.pick} />
        )}
        <View style={{ flex: 1 }}>
          <T w={700}>Logo yoki do‘kon rasmi</T>
          <Muted>Ixtiyoriy. Kvadrat rasm yaxshi ko‘rinadi.</Muted>
          {b.logo_url ? <LinkBtn label="Olib tashlash" style={{ marginTop: 4 }} onPress={() => set({ logo_url: null })} /> : null}
        </View>
      </View>
      {pic.sheet}
      <Label>Biznes nomi</Label>
      <Input value={b.name} onChangeText={(name) => set({ name })} maxLength={60} placeholder="Masalan: Techno Market" />
      <Label>Faoliyat turi</Label>
      <Select title="Faoliyat turi" value={b.category} options={types.map((t) => ({ value: t, label: t }))} onChange={(category) => set({ category })} />
      <Label>Telefon</Label>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line3, backgroundColor: '#fff', paddingHorizontal: 14, justifyContent: 'center' }}>
          <T w={800}>+998</T>
        </View>
        <Input keyboardType="phone-pad" value={b.phone} onChangeText={(t) => set({ phone: t.replace(/^\+?998/, '').replace(/[^\d ]/g, '').slice(0, 12) })} placeholder="90 123 45 67" style={{ flex: 1, minWidth: 0 }} />
      </View>
      <Hint>Xaridorlar shu raqamga qo‘ng‘iroq qiladi</Hint>
      <Label>Hudud</Label>
      <Select
        title="Hudud"
        value={b.area}
        options={AREAS.map((a) => ({ value: a.id, label: a.label }))}
        onChange={(id) => {
          const a = areaById(id)
          set({ area: a.id, lat: a.lat, lng: a.lng })
        }}
      />
      <Label>Manzil</Label>
      <Input value={b.address} onChangeText={(address) => set({ address })} maxLength={120} placeholder="Masalan: Chortoq, Navoiy ko‘chasi, 12" />
      <Label>Xaritadagi joyi</Label>
      <View style={{ height: 260, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
        <MapView key={b.area} points={[]} center={b} zoom={15} pick={b} onPick={(p) => set(p)} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 8 }}>
        <Muted s={12.5} style={{ flexShrink: 1 }}>
          Do‘koningiz joyini xaritada bosing
        </Muted>
        <LinkBtn
          icon="locate"
          label="Men shu yerdaman"
          onPress={async () => {
            const p = await position()
            if (p) set(p)
          }}
        />
      </View>
      <Label>Ish kunlari</Label>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {DAYS.map((n, i) => {
          const k = String(i + 1)
          const on = b.days.includes(k)
          return (
            <Press key={k} accessibilityRole="checkbox" accessibilityLabel={n} accessibilityState={{ checked: on }} onPress={() => set({ days: on ? b.days.replace(k, '') : [...b.days, k].sort().join('') })} style={{ flex: 1, height: 44, borderRadius: 12, borderWidth: on ? 0 : 1, borderColor: C.line3, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {on && <Grad style={StyleSheet.absoluteFill} />}
              <T s={13.5} w={800} c={on ? '#fff' : C.muted}>
                {n}
              </T>
            </Press>
          )
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(
          [
            ['Ochiladi', 'open_time', '09:00'],
            ['Yopiladi', 'close_time', '21:00'],
          ] as const
        ).map(([l, k, ph]) => (
          <View key={k} style={{ flex: 1 }}>
            <Label>{l}</Label>
            <Input value={b[k]} placeholder={ph} maxLength={5} keyboardType="numbers-and-punctuation" onChangeText={(t) => set({ [k]: t })} onBlur={() => set({ [k]: fixTime(b[k]) })} />
          </View>
        ))}
      </View>
      <Hint>24 soatlik formatda. Kechasi ishlasangiz: 10:00 va 02:00.</Hint>
    </>
  )
}
