import { router, useLocalSearchParams } from 'expo-router'
import { useMemo } from 'react'
import { FlatList, ScrollView, View } from 'react-native'
import { categoryById } from '@shared/categories'
import { money } from '@shared/format'
import { compareGroup, parseSearch, searchHref, SORT_LABEL, type SearchState } from '@shared/search'
import { useApi } from '@/lib/api'
import { C, MAX_W } from '@/lib/theme'
import { BizRow, RowCard, type Item } from '@/ui/cards'
import { Btn, Card, Chip, Empty, Eyebrow, Grad, Muted, Pic, T, Tag } from '@/ui/core'
import { kbProps, Tabs } from '@/ui/form'
import { ResultsMap } from '@/ui/results-map'
import { Gate, Screen } from '@/ui/screen'
import { SearchTop } from '@/ui/search'

const KEYS = ['q', 'k', 'tur', 'saralash', 'km', 'min', 'max', 'reyting', 'ochiq', 'mavjud', 'yetkazish', 'view', 'n', 'fokus']

export default function Search() {
  const params = useLocalSearchParams<Record<string, string>>()
  const s = parseSearch(params)
  const apply = (next: Partial<SearchState>) => {
    const p = new URLSearchParams(searchHref(next).split('?')[1] || '')
    router.setParams(Object.fromEntries(KEYS.map((k) => [k, p.get(k) ?? undefined])))
  }
  const q = useApi('search', 'search' + searchHref({ ...s, view: 'royxat', n: 24 }).slice('/qidiruv'.length))
  const isBiz = s.tur === 'biznes'
  const items = useMemo(() => q.data?.items ?? [], [q.data])
  const top = <SearchTop s={s} onApply={apply} focus={params.fokus === '1'} />

  if (s.view === 'xarita' && !isBiz)
    return (
      <Screen fixed pad={false} top={top}>
        {q.data ? (
          <ResultsMap
            items={items}
            head={
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Tag tone="white" label={`${q.data.total} ta natija`} />
                <Btn kind="white" sm icon="list" label="Ro‘yxat" onPress={() => apply({ ...s, view: 'royxat' })} style={{ boxShadow: '0 2px 8px rgba(14,20,51,0.12)' }} />
              </View>
            }
          />
        ) : (
          <View style={{ flex: 1, backgroundColor: C.bg }}>
            <Gate q={q} />
          </View>
        )}
      </Screen>
    )

  const bizs = q.data?.businesses ?? []
  const head = (
    <View>
      <Tabs items={[{ value: 'hammasi', label: 'Hammasi' }, { value: 'mahsulot', label: 'Mahsulot' }, { value: 'xizmat', label: 'Xizmat' }, { value: 'biznes', label: 'Biznes' }]} value={s.tur} onChange={(tur) => apply({ ...s, tur, n: 24 })} />
      <Active s={s} apply={apply} />
      {q.data && (
        <Muted s={13.5} style={{ marginTop: 2, marginBottom: 12 }}>
          <T s={13.5} w={800}>
            {q.data.total} ta natija
          </T>
          {isBiz ? '' : ` · ${SORT_LABEL[s.saralash]} bo‘yicha`}
        </Muted>
      )}
      {!isBiz && bizs.length > 0 && (
        <View style={{ marginBottom: 16, gap: 10 }}>
          <Eyebrow>Bizneslar</Eyebrow>
          {bizs.map((b) => (
            <BizRow key={b.id} b={b} />
          ))}
        </View>
      )}
      {s.q && !isBiz ? <Compare items={items} /> : null}
    </View>
  )
  const empty = !q.data ? (
    <Gate q={q} />
  ) : isBiz ? (
    <Empty icon="store" title="Biznes topilmadi" text="Boshqa so‘z bilan qidirib ko‘ring yoki masofani oshiring." />
  ) : (
    <Empty icon="searchx" title="Hech narsa topilmadi" text={s.q ? `“${s.q}” bo‘yicha e’lon yo‘q. So‘zni qisqartiring yoki filtrlarni olib tashlang.` : 'Filtrlarni o‘zgartirib ko‘ring.'} action={<Btn kind="soft" label="Filtrlarni tozalash" onPress={() => apply({ q: s.q })} />} />
  )
  return (
    <Screen
      fixed
      style={{ padding: 0 }}
      top={top}
      over={
        !isBiz && items.length > 0 ? (
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 16, alignItems: 'center' }}>
            <Btn icon="map" label="Xaritada ko‘rish" h={52} onPress={() => apply({ ...s, view: 'xarita' })} style={{ borderRadius: 26, paddingHorizontal: 22, overflow: 'hidden' }} />
          </View>
        ) : null
      }
    >
      <FlatList
        {...kbProps}
        data={isBiz ? [] : items}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => <RowCard c={item} />}
        ListHeaderComponent={head}
        ListEmptyComponent={isBiz && bizs.length ? <View style={{ gap: 10 }}>{bizs.map((b) => <BizRow key={b.id} b={b} />)}</View> : empty}
        contentContainerStyle={{ padding: 16, paddingTop: 10, paddingBottom: 90, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}
        initialNumToRender={8}
        windowSize={9}
      />
    </Screen>
  )
}

function Active({ s, apply }: { s: SearchState; apply: (s: Partial<SearchState>) => void }) {
  const c: [string, Partial<SearchState>][] = []
  if (s.k) c.push([categoryById(s.k).name, { k: '' }])
  if (s.km) c.push([`${s.km} km gacha`, { km: 0 }])
  if (s.min) c.push([`${money(s.min)} dan`, { min: 0 }])
  if (s.max) c.push([`${money(s.max)} gacha`, { max: 0 }])
  if (s.reyting) c.push([`★ ${String(s.reyting).replace('.', ',')}+`, { reyting: 0 }])
  if (s.ochiq) c.push(['Hozir ochiq', { ochiq: false }])
  if (s.mavjud) c.push(['Faqat mavjud', { mavjud: false }])
  if (s.yetkazish) c.push(['Yetkazib berish', { yetkazish: false }])
  if (!c.length) return null
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 12 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: 'center' }}>
      {c.map(([label, patch]) => (
        <Chip key={label} sm soft label={label} iconEnd="x" onPress={() => apply({ ...s, ...patch })} />
      ))}
      <Btn kind="ghost" sm label="Tozalash" h={34} onPress={() => apply({ q: s.q, tur: s.tur })} />
    </ScrollView>
  )
}

function Compare({ items }: { items: Item[] }) {
  const g = useMemo(() => compareGroup(items), [items])
  if (!g) return null
  const a = g.items[0]
  const z = g.items[g.items.length - 1]
  return (
    <Card style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Pic uri={a.photo} style={{ width: 52, height: 52, borderRadius: 12 }} />
        <View style={{ flex: 1 }}>
          <Eyebrow c={C.green}>Narxlar solishtirildi</Eyebrow>
          <T s={16} w={700}>
            {g.title}
          </T>
          <Muted>
            {g.items.length} ta do‘konda · farq {money(z.price - a.price)} so‘m
          </Muted>
        </View>
      </View>
      <View style={{ height: 22, marginTop: 16, marginBottom: 6, marginHorizontal: 6 }}>
        <Grad style={{ position: 'absolute', left: 0, right: 0, top: 10, height: 3, borderRadius: 3, opacity: 0.55 }} />
        {g.items.map((c, i) => {
          const pos = z.price > a.price ? ((c.price - a.price) / (z.price - a.price)) * 100 : (i / Math.max(1, g.items.length - 1)) * 100
          const bg = i ? C.mid : C.green
          return <View key={c.id} style={{ position: 'absolute', left: `${pos}%`, marginLeft: -9, top: 3, width: 17, height: 17, borderRadius: 9, backgroundColor: bg, borderWidth: 3, borderColor: '#fff', boxShadow: `0 0 0 1px ${bg}` }} />
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
        <T s={13} w={700} c={C.green} style={{ flexShrink: 1 }}>
          {money(a.price)} · <T s={13} w={700} c={C.ink2}>{a.biz_name}</T>
        </T>
        <T s={13} w={700} style={{ flexShrink: 1, textAlign: 'right' }}>
          {money(z.price)} · <T s={13} w={700} c={C.muted}>{z.biz_name}</T>
        </T>
      </View>
      <Btn kind="soft" sm block label="Narxlarni solishtirish" iconEnd="chev" href={`/e/${a.id}`} style={{ marginTop: 12 }} />
    </Card>
  )
}
