import { useState } from 'react'
import { View } from 'react-native'
import { money, relShort } from '@shared/format'
import { back } from '@/lib/actions'
import { post, useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { ConfirmAll } from '@/ui/confirm-prices'
import { Btn, Card, Empty, H3, HRow, List, ListTitle, Muted, Pic, T, Tile } from '@/ui/core'
import { Input, MoneyInput } from '@/ui/form'
import { Gate, Screen, TopBack } from '@/ui/screen'
import { useSellerGate } from '@/ui/seller'
import { toast } from '@/ui/toast'

export default function Prices() {
  const { token } = useStore()
  const gate = useSellerGate('/biznes/narxlar')
  const q = useApi('sellerListings', token ? 'seller/listings' : null)
  const [vals, setVals] = useState<Record<string, number>>({})
  const [find, setFind] = useState('')
  const [busy, setBusy] = useState(false)
  const rows = (q.data?.rows ?? []).filter((r) => r.status === 'active').sort((a, b) => a.title.localeCompare(b.title))
  const changed = rows.filter((r) => vals[r.id] && vals[r.id] !== r.price)
  const oldest = rows.reduce<string | null>((m, r) => (!m || r.price_checked_at < m ? r.price_checked_at : m), null)
  const save = async () => {
    setBusy(true)
    const r = await post<{ changed?: number }>('seller/prices/save', { updates: changed.map((c) => ({ id: c.id, price: vals[c.id] })) })
    setBusy(false)
    toast(r.ok ? (r.changed ? `${r.changed} ta narx yangilandi, hammasi tasdiqlandi` : 'Hammasi tasdiqlandi') : r.error)
    if (r.ok) back('/biznes')
  }
  return (
    <Screen nav={null} top={<TopBack fallback="/biznes" />} title="Narxlarni tasdiqlash" bar={rows.length ? <Btn grow busy={busy} label={`Saqlash va tasdiqlash${changed.length ? ` · ${changed.length} ta` : ''}`} onPress={save} /> : null}>
      {gate ??
        (!q.data ? (
          <Gate q={q} />
        ) : !rows.length ? (
          <Empty icon="box" title="Faol e’lon yo‘q" />
        ) : (
          <>
            <Card style={{ alignItems: 'center' }}>
              <Tile icon="checkc" tone="green" size={56} r={16} />
              <H3 mt={12} center>
                Narxlaringiz hali ham to‘g‘rimi?
              </H3>
              <Muted mt={4} center>
                {rows.length} ta faol e’lon{oldest ? ` · eng eski tasdiq: ${relShort(oldest)}` : ''}
              </Muted>
              <View style={{ alignSelf: 'stretch', marginTop: 16 }}>
                <ConfirmAll block onDone={() => back('/biznes')} />
              </View>
              <Muted s={12} center mt={10}>
                Tasdiqlangan narxlar xaridorga “Narx bugun tasdiqlangan” belgisi bilan ko‘rinadi.
              </Muted>
            </Card>
            <ListTitle>Yoki o‘zgarganini yozing</ListTitle>
            {rows.length > 6 && <Input value={find} onChangeText={setFind} placeholder="Mahsulotni topish" style={{ marginBottom: 12 }} />}
            <List>
              {rows
                .filter((r) => r.title.toLowerCase().includes(find.trim().toLowerCase()))
                .map((r, i) => {
                  const v = vals[r.id] ?? r.price
                  const ch = v !== r.price
                  return (
                    <HRow key={r.id} gap={12} style={{ paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2, backgroundColor: ch ? C.tint : '#fff' }}>
                      {r.photo ? <Pic uri={r.photo} style={{ width: 52, height: 52, borderRadius: 12 }} /> : <Tile icon="image" size={52} />}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <T s={14.5} w={700} numberOfLines={2}>
                          {r.title}
                        </T>
                        <Muted>
                          {ch ? (
                            <>
                              <T s={13} c={C.muted} strike>
                                {money(r.price)}
                              </T>
                              <T s={13} w={700} c={C.link}>
                                {'  o‘zgardi'}
                              </T>
                            </>
                          ) : (
                            `Hozir: ${money(r.price)} ${r.unit}`
                          )}
                        </Muted>
                      </View>
                      <MoneyInput accessibilityLabel={`${r.title} narxi`} value={v} onChange={(n) => setVals((x) => ({ ...x, [r.id]: n }))} style={{ width: 128, height: 48, borderRadius: 12, textAlign: 'right', paddingHorizontal: 12 }} />
                    </HRow>
                  )
                })}
            </List>
          </>
        ))}
    </Screen>
  )
}
