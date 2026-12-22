import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { freshness, money } from '@shared/format'
import type { Json, SellerListing } from '@shared/types'
import { confirm, go } from '@/lib/actions'
import { post, useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Btn, Card, Empty, HRow, Icon, LinkBtn, List, Pic, Press, Row, T, Tag, Tile } from '@/ui/core'
import { Sheet, Tabs } from '@/ui/form'
import { Gate, Screen, TopBack } from '@/ui/screen'
import { useSellerGate } from '@/ui/seller'
import { toast } from '@/ui/toast'

type L = Json<SellerListing>
const NONE = { faol: 'Faol e’lon yo‘q', tugagan: 'Tugagan e’lon yo‘q', qoralama: 'Qoralama yo‘q' }

export default function MyListings() {
  const { token } = useStore()
  const p = useLocalSearchParams<{ tab?: string }>()
  const tab = p.tab === 'tugagan' || p.tab === 'qoralama' ? p.tab : 'faol'
  const gate = useSellerGate('/biznes/elonlar')
  const q = useApi('sellerListings', token ? 'seller/listings' : null)
  const [menu, setMenu] = useState<L | null>(null)
  const rows = q.data?.rows ?? []
  const groups = { faol: rows.filter((r) => r.status === 'active' && r.available), tugagan: rows.filter((r) => r.status === 'active' && !r.available), qoralama: rows.filter((r) => r.status !== 'active') }
  const cur = groups[tab]
  const stale = groups.faol.filter((r) => freshness(r.price_checked_at).stale).length
  const act = async (l: L, action: string, msg: string) => {
    setMenu(null)
    const run = async () => {
      const r = await post(`seller/listings/${l.id}/action`, { action })
      toast(r.ok ? msg : r.error)
      q.reload()
    }
    if (action === 'delete') confirm('E’lon o‘chirilsinmi?', 'Bu amalni qaytarib bo‘lmaydi.', 'O‘chirish', run)
    else await run()
  }
  return (
    <Screen nav="seller" top={<TopBack fallback="/biznes" />} title="E’lonlarim" query={token ? q : undefined}>
      {gate ??
        (!q.data ? (
          <Gate q={q} />
        ) : (
          <>
            <Tabs items={[{ value: 'faol', label: 'Faol', n: groups.faol.length }, { value: 'tugagan', label: 'Tugagan', n: groups.tugagan.length }, { value: 'qoralama', label: 'Qoralama', n: groups.qoralama.length }]} value={tab} onChange={(t) => router.setParams({ tab: t })} />
            {stale > 0 && tab === 'faol' && (
              <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 12 }}>
                <Tile icon="clock" tone="amber" />
                <T s={13} w={700} grow>
                  {stale} ta e’lon narxi 3 kundan beri tasdiqlanmagan
                </T>
                <LinkBtn label="Tasdiqlash" href="/biznes/narxlar" />
              </Card>
            )}
            {cur.length ? (
              <List>
                {cur.map((l, i) => (
                  <Item key={l.id} l={l} first={!i} onMenu={() => setMenu(l)} />
                ))}
              </List>
            ) : (
              <Empty icon="box" title={NONE[tab]} text="Mahsulot yoki xizmatingizni rasm bilan joylang — xaridorlar sizni topadi." />
            )}
            <Btn kind="outline" block icon="plus" label="Yangi e’lon qo‘shish" href="/biznes/elon/yangi" style={{ marginTop: 16 }} />
          </>
        ))}
      <Sheet open={Boolean(menu)} title={menu?.title || ''} onClose={() => setMenu(null)}>
        {menu && (
          <List>
            <Row first icon="pencil" title="Tahrirlash" onPress={() => (setMenu(null), go(`/biznes/elon/${menu.id}`))} />
            {menu.status === 'active' ? (
              <>
                <Row icon="checkc" tone="green" title="Narx to‘g‘ri" onPress={() => act(menu, 'confirm', 'Narx tasdiqlandi')} />
                {menu.available ? <Row icon="ban" title="Tugadi" onPress={() => act(menu, 'sold', '“Tugagan” deb belgilandi')} /> : <Row icon="check" title="Yana sotuvda" onPress={() => act(menu, 'available', 'Yana sotuvda')} />}
                <Row icon="eyeoff" title="Yashirish" onPress={() => act(menu, 'hide', 'E’lon yashirildi')} />
              </>
            ) : (
              <Row icon="eye" title="E’lon qilish" onPress={() => act(menu, 'publish', 'E’lon chiqdi')} />
            )}
            <Row icon="trash" danger title="O‘chirish" onPress={() => act(menu, 'delete', 'E’lon o‘chirildi')} />
          </List>
        )}
      </Sheet>
    </Screen>
  )
}

function Item({ l, first, onMenu }: { l: L; first: boolean; onMenu: () => void }) {
  const f = freshness(l.price_checked_at)
  const live = l.status === 'active'
  const c = live && !f.stale ? C.green : C.muted
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: 14, borderTopWidth: first ? 0 : 1, borderTopColor: C.line2 }}>
      <Press href={`/e/${l.id}`} style={{ flex: 1, flexDirection: 'row', gap: 12 }}>
        {l.photo ? <Pic uri={l.photo} style={{ width: 72, height: 72, borderRadius: 12 }} /> : <Tile icon="image" size={72} />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <T w={800} numberOfLines={1}>
            {l.title}
          </T>
          <T s={17} w={800} mt={2}>
            {money(l.price)}
            <T s={12.5} w={600} c={C.muted}>{` ${l.unit}`}</T>
          </T>
          <T s={12.5} c={C.muted} mt={2}>
            {l.views} ko‘rish · {l.saves} saqlash{l.kind === 'service' ? ' · xizmat' : ''}
          </T>
          <HRow gap={5} style={{ marginTop: 4 }}>
            <Icon name={!live ? 'eyeoff' : f.stale ? 'clock' : 'checkc'} size={14} color={c} />
            <T s={12.5} w={700} c={c} style={{ flexShrink: 1 }}>
              {live ? f.text : 'Xaridorlarga ko‘rinmaydi'}
            </T>
          </HRow>
        </View>
      </Press>
      <View style={{ alignItems: 'flex-end', gap: 8 }}>
        <Press onPress={onMenu} hitSlop={8} accessibilityLabel={`${l.title}: amallar`} style={{ width: 36, height: 34, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="more" color={C.link} />
        </Press>
        {live && <Tag tone={l.available ? 'green' : ''} dot={l.available} label={l.available ? 'Bor' : 'Tugagan'} />}
      </View>
    </View>
  )
}
