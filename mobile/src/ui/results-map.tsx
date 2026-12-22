import { useMemo, useRef, useState, type ReactNode } from 'react'
import { FlatList, useWindowDimensions, View } from 'react-native'
import { km, money, priceShort, unitTail } from '@shared/format'
import { areaById } from '@shared/geo'
import { useStore } from '@/lib/store'
import { C, shadowLg } from '@/lib/theme'
import type { Item } from './cards'
import { Chip, Muted, Pic, Press, Price, T } from './core'
import type { Point } from './geo'
import { MapView } from './map'

/** Natijalar xaritada: belgi bosilsa, pastdagi ro‘yxat shu do‘konga torayadi. */
export function ResultsMap({ items, head }: { items: Item[]; head?: ReactNode }) {
  const { area, loc } = useStore()
  const { width } = useWindowDimensions()
  const [sel, setSel] = useState<string | null>(null)
  const list = useRef<FlatList<Item>>(null)
  const groups = useMemo(() => {
    const m = new Map<string, Item[]>()
    for (const it of items) m.set(it.biz_id, [...(m.get(it.biz_id) || []), it])
    return m
  }, [items])
  const points = useMemo<Point[]>(
    () =>
      [...groups.entries()].map(([id, arr]) => {
        const best = arr.reduce((a, b) => (b.price < a.price ? b : a))
        return { id, lat: best.lat, lng: best.lng, label: priceShort(best.price) + unitTail(best.unit) + (arr.length > 1 ? ` +${arr.length - 1}` : ''), tone: arr.some((x) => x.cheapest) ? 'cheap' : 'default', title: best.biz_name }
      }),
    [groups],
  )
  const cur = sel ? groups.get(sel) : undefined
  const shown = (cur || items).slice(0, 60)
  const w = Math.min(420, Math.round((width - 24) * 0.86))
  return (
    <View style={{ flex: 1 }}>
      <MapView
        points={points}
        center={loc || areaById(area)}
        me={loc}
        selected={cur ? sel : null}
        onSelect={(id) => {
          setSel((x) => (x === id ? null : id))
          list.current?.scrollToOffset({ offset: 0, animated: false })
        }}
        pad={{ top: 60, bottom: 160, side: 60 }}
      />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 16 }}>
        {head ? <View style={{ paddingHorizontal: 12, marginBottom: 8 }}>{head}</View> : null}
        {cur ? (
          <View style={{ paddingHorizontal: 12, marginBottom: 8, flexDirection: 'row' }}>
            <Chip sm on label={cur[0].biz_name} iconEnd="x" onPress={() => setSel(null)} />
          </View>
        ) : null}
        <FlatList
          ref={list}
          horizontal
          data={shown}
          keyExtractor={(c) => c.id}
          showsHorizontalScrollIndicator={false}
          snapToInterval={w + 10}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: 12, gap: 10 }}
          getItemLayout={(_, i) => ({ length: w + 10, offset: (w + 10) * i, index: i })}
          renderItem={({ item: it }) => (
            <Press href={`/e/${it.id}`} accessibilityLabel={`${it.title}, ${money(it.price)} ${it.unit}`} style={[{ width: w, backgroundColor: '#fff', borderRadius: 20, padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }, shadowLg]}>
              <Pic uri={it.photo} style={{ width: 76, height: 76, borderRadius: 14 }} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T w={700} numberOfLines={1}>
                  {it.title}
                </T>
                <Price value={it.price} unit={it.unit} s={17} cheap={it.cheapest} small={14} />
                <Muted numberOfLines={1}>
                  {km(it.dist)} · {it.biz_name} ·{' '}
                  <T s={13} w={it.openState.open ? 700 : 500} c={it.openState.open ? C.green : C.muted}>
                    {it.openState.open ? 'Ochiq' : 'Yopiq'}
                  </T>
                </Muted>
              </View>
            </Press>
          )}
          ListEmptyComponent={
            <View style={[{ width: w, backgroundColor: '#fff', borderRadius: 20, padding: 16 }, shadowLg]}>
              <T>Bu hududda natija yo‘q</T>
            </View>
          }
        />
      </View>
    </View>
  )
}
