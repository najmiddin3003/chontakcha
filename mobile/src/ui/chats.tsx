import { View } from 'react-native'
import { relShort, shortName } from '@shared/format'
import type { ConvRow, Json } from '@shared/types'
import { C } from '@/lib/theme'
import { Avatar, BadgeN, Empty, List, Muted, Press, T, Tag } from './core'

export function ConvList({ rows, seller }: { rows: Json<ConvRow>[]; seller?: boolean }) {
  if (!rows.length) return <Empty icon="chat" title="Hali xabar yo‘q" text={seller ? 'Xaridorlar yozsa, shu yerda ko‘rasiz.' : 'E’lon sahifasida “Chat” tugmasini bosib sotuvchiga yozing.'} />
  return (
    <>
      <List>
        {rows.map((r, i) => {
          const un = r.unread > 0
          return (
            <Press key={r.id} href={`/xabarlar/${r.id}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2 }}>
              {r.role === 'buyer' ? <Avatar name={r.biz_name} color={r.biz_color} uri={r.biz_logo} /> : <Avatar person name={r.buyer_name} />}
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <T s={15.5} w={800} numberOfLines={1} style={{ flexShrink: 1 }}>
                    {r.role === 'buyer' ? r.biz_name : shortName(r.buyer_name)}
                  </T>
                  {r.role === 'seller' && <Tag small tone="blue" label="Xaridor" />}
                </View>
                {r.l_title ? <Muted numberOfLines={1}>{r.l_title}</Muted> : null}
                <T s={14} w={un ? 700 : 500} c={un ? C.ink : C.ink2} mt={2} numberOfLines={1}>
                  {r.last_text || 'Suhbat boshlandi'}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <T s={12.5} w={un ? 800 : 500} c={un ? C.link : C.muted}>
                  {relShort(r.last_at)}
                </T>
                <BadgeN n={r.unread} />
              </View>
            </Press>
          )
        })}
      </List>
      <Muted center mt={16}>
        Suhbatlar 6 oy saqlanadi
      </Muted>
    </>
  )
}
