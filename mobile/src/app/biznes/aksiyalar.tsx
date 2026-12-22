import { useState } from 'react'
import { View } from 'react-native'
import { addDays, dayLong, money, tkDate } from '@shared/format'
import { confirm } from '@/lib/actions'
import { post, useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Btn, Card, H3, HRow, Icon, List, ListTitle, Muted, Pic, Press, T, Tile } from '@/ui/core'
import { Err, Hint, Input, Label, Select } from '@/ui/form'
import { Gate, Screen, TopBack } from '@/ui/screen'
import { useSellerGate } from '@/ui/seller'
import { toast } from '@/ui/toast'

export default function Promotions() {
  const { token } = useStore()
  const gate = useSellerGate('/biznes/aksiyalar')
  const q = useApi('sellerPromos', token ? 'seller/promos' : null)
  const listings = useApi('sellerListings', token ? 'seller/listings' : null).data?.rows.filter((l) => l.status === 'active') ?? []
  const today = tkDate()
  const opts = ([[2, '3 kun'], [6, '1 hafta'], [13, '2 hafta'], [29, '1 oy']] as const).map(([n, l]) => ({ value: addDays(today, n), label: `${dayLong(addDays(today, n))}gacha (${l})` }))
  const [body, setBody] = useState('')
  const [listing, setListing] = useState('')
  const [until, setUntil] = useState(opts[1].value)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const send = async () => {
    setBusy(true)
    const r = await post<{ reach?: number }>('seller/promos/create', { body, listing, until })
    setBusy(false)
    setError(r.ok ? undefined : r.error)
    if (!r.ok) return
    toast(`Joylandi${r.reach ? ` — ${r.reach} kuzatuvchiga yuborildi` : ''}`)
    setBody('')
    setListing('')
    q.reload()
  }
  return (
    <Screen nav="seller" top={<TopBack fallback="/biznes" />} title="Aksiya va yangiliklar" query={token ? q : undefined}>
      {gate ??
        (!q.data ? (
          <Gate q={q} />
        ) : (
          <>
            <Card>
              <HRow between style={{ marginBottom: 12 }}>
                <H3>Kuzatuvchilarga xabar</H3>
                <HRow gap={4}>
                  <Icon name="users" size={16} color={C.muted} />
                  <Muted>{q.data.followers} kishi</Muted>
                </HRow>
              </HRow>
              <Input area value={body} onChangeText={setBody} maxLength={160} placeholder="Masalan: Dam olish kunlari barcha soch quritgichlarga 10% chegirma!" />
              <Muted s={12} mt={6} style={{ textAlign: 'right' }}>
                {body.length}/160
              </Muted>
              <Label opt="ixtiyoriy">Biriktirilgan e’lon</Label>
              <Select title="Biriktirilgan e’lon" value={listing} options={[{ value: '', label: 'Biriktirmaslik' }, ...listings.map((l) => ({ value: l.id, label: `${l.title} — ${money(l.price)} ${l.unit}` }))]} onChange={setListing} />
              <Label>Muddati</Label>
              <Select title="Muddati" value={until} options={opts} onChange={setUntil} />
              <Err>{error}</Err>
              <Btn block icon="send" label="Joylash" busy={busy} disabled={body.trim().length < 5} onPress={send} style={{ marginTop: 16 }} />
            </Card>
            <Hint>Aksiya biznes sahifangizda va e’lonlaringizda ko‘rinadi, kuzatuvchilarga bildirishnoma boradi.</Hint>
            {q.data.rows.length > 0 && (
              <>
                <ListTitle>Oldingi xabarlar</ListTitle>
                <List>
                  {q.data.rows.map((p, i) => (
                    <HRow key={p.id} gap={14} style={{ paddingHorizontal: 16, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2 }}>
                      {p.photo ? <Pic uri={p.photo} style={{ width: 48, height: 48, borderRadius: 12 }} /> : <Tile icon="megaphone" />}
                      <View style={{ flex: 1 }}>
                        <T s={15.5} w={700}>
                          {p.body}
                        </T>
                        <Muted mt={2}>
                          {p.until ? `${dayLong(p.until)}gacha` : 'Muddatsiz'} · {p.reach} kishiga yuborildi{p.until && p.until < today ? ' · tugagan' : ''}
                        </Muted>
                      </View>
                      <Press
                        accessibilityLabel="O‘chirish"
                        hitSlop={8}
                        onPress={() =>
                          confirm('Aksiya o‘chirilsinmi?', '', 'O‘chirish', async () => {
                            const r = await post(`seller/promos/${p.id}/delete`)
                            if (!r.ok) toast(r.error)
                            q.reload()
                          })
                        }
                        style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Icon name="trash" size={16} color={C.link} />
                      </Press>
                    </HRow>
                  ))}
                </List>
              </>
            )}
          </>
        ))}
    </Screen>
  )
}
