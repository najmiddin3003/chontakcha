import { useState } from 'react'
import { View } from 'react-native'
import type { BusinessInput } from '@shared/seller-types'
import { back } from '@/lib/actions'
import { post, useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { Btn, Card } from '@/ui/core'
import { Err, Input, Label, MoneyInput, SwitchRow } from '@/ui/form'
import { Gate, Screen, TopBack } from '@/ui/screen'
import { BizFields, bizError, fullPhone, localPhone, NoBiz, useSellerGate } from '@/ui/seller'
import { toast } from '@/ui/toast'

export default function BusinessInfo() {
  const { token } = useStore()
  const gate = useSellerGate('/biznes/malumot')
  const q = useApi('sellerBusiness', token ? 'seller/business' : null)
  if (!gate && q.data) return <Form initial={q.data.biz} />
  return (
    <Screen nav={null} top={<TopBack fallback="/biznes" />} title="Biznes ma’lumotlari">
      {gate ?? (q.data === null ? <NoBiz /> : <Gate q={q} />)}
    </Screen>
  )
}

function Form({ initial }: { initial: BusinessInput }) {
  const [b, setB] = useState<BusinessInput>({ ...initial, phone: localPhone(initial.phone) })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (p: Partial<BusinessInput>) => setB((x) => ({ ...x, ...p }))
  const save = async () => {
    const e = bizError(b)
    setError(e)
    if (e) return toast(e)
    setBusy(true)
    const r = await post('seller/business/save', { ...b, phone: fullPhone(b.phone) })
    setBusy(false)
    if (!r.ok) setError(r.error)
    toast(r.ok ? 'Saqlandi' : r.error)
    if (r.ok) back('/biznes')
  }
  return (
    <Screen nav={null} top={<TopBack fallback="/biznes" />} title="Biznes ma’lumotlari" sub="Xaridorlar biznes sahifangizda shularni ko‘radi" bar={<Btn grow label="Saqlash" busy={busy} onPress={save} />}>
      <BizFields b={b} set={set} />
      <Label opt="ixtiyoriy">Biz haqimizda</Label>
      <Input area value={b.about} onChangeText={(about) => set({ about })} maxLength={600} placeholder="Nima sotasiz, qanday afzalliklaringiz bor" />
      <Card style={{ marginTop: 16 }}>
        <SwitchRow on={b.delivery} onChange={(delivery) => set({ delivery })} label="Yetkazib berish" sub="Yangi e’lonlar uchun standart shartlar" />
        {b.delivery && (
          <>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <Label first>Narxi, so‘m</Label>
                <MoneyInput zero value={b.delivery_fee} onChange={(delivery_fee) => set({ delivery_fee })} />
              </View>
              <View style={{ flex: 1 }}>
                <Label first>Vaqti</Label>
                <Input value={b.delivery_eta} onChangeText={(delivery_eta) => set({ delivery_eta })} placeholder="1 kun ichida" maxLength={40} />
              </View>
            </View>
            <Label>Hudud</Label>
            <Input value={b.delivery_area} onChangeText={(delivery_area) => set({ delivery_area })} placeholder="Chortoq tumani" maxLength={60} />
          </>
        )}
      </Card>
      <Err>{error}</Err>
    </Screen>
  )
}
