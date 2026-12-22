import { useState } from 'react'
import { TextInput, View } from 'react-native'
import { CATEGORIES } from '@shared/categories'
import { filterCount, parseSearch, SORT_LABEL, type SearchState } from '@shared/search'
import { back } from '@/lib/actions'
import { C, FONT } from '@/lib/theme'
import { BadgeN, Btn, Chip, Icon, Press, T } from './core'
import { MoneyInput, Select, Sheet, SwitchRow } from './form'
import { CBtn } from './screen'

/** Qidiruv maydoni va filtr tugmasi (xarita va natijalar tepasida). */
export function SearchTop({ s, onApply, focus }: { s: SearchState; onApply: (s: SearchState) => void; focus?: boolean }) {
  const [q, setQ] = useState(s.q)
  const [prev, setPrev] = useState(s.q)
  const [open, setOpen] = useState(false)
  if (prev !== s.q) {
    setPrev(s.q)
    setQ(s.q)
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <CBtn white round icon="back" label="Orqaga" onPress={() => back('/')} />
      <View style={{ flex: 1, height: 48, borderRadius: 14, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: 8, boxShadow: '0 4px 18px rgba(14,20,51,0.14)' }}>
        <Icon name="search" size={22} color={C.mid} />
        <TextInput
          value={q}
          onChangeText={setQ}
          autoFocus={focus}
          placeholder="Nima qidiryapsiz?"
          placeholderTextColor={C.ph}
          accessibilityLabel="Qidiruv"
          returnKeyType="search"
          autoCorrect={false}
          maxLength={80}
          onSubmitEditing={() => onApply({ ...s, q: q.trim(), n: 24 })}
          style={{ flex: 1, minWidth: 0, height: 48, fontSize: 16, fontFamily: FONT[600], color: C.ink, padding: 0, outlineWidth: 0 }}
        />
        {q ? (
          <Press
            accessibilityLabel="Tozalash"
            onPress={() => {
              setQ('')
              if (s.q) onApply({ ...s, q: '', n: 24 })
            }}
            style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="x" size={18} color={C.muted} />
          </Press>
        ) : null}
      </View>
      <CBtn white icon="sliders" label="Filtr" onPress={() => setOpen(true)}>
        <BadgeN n={filterCount(s)} style={{ position: 'absolute', top: -5, right: -5, backgroundColor: C.link }} />
      </CBtn>
      {open && <Filter s={s} onClose={() => setOpen(false)} onApply={onApply} />}
    </View>
  )
}

const TOGGLES = [
  ['ochiq', 'Hozir ochiq', 'Faqat hozir ishlayotgan do‘konlar'],
  ['mavjud', 'Faqat mavjud', 'Tugagan mahsulotlarni yashirish'],
  ['yetkazish', 'Yetkazib berish bor', 'Do‘kon o‘zi olib keladi'],
] as const

function Filter({ s, onClose, onApply }: { s: SearchState; onClose: () => void; onApply: (s: SearchState) => void }) {
  const [st, setSt] = useState(s)
  const set = (p: Partial<SearchState>) => setSt((x) => ({ ...x, ...p }))
  const chips = <V extends string | number>(items: [V, string][], cur: V, on: (v: V) => void) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map(([v, l]) => (
        <Chip key={String(v)} sm label={l} on={v === cur} onPress={() => on(v)} />
      ))}
    </View>
  )
  const h = (t: string) => (
    <T s={15} w={800} style={{ marginTop: 18, marginBottom: 10 }}>
      {t}
    </T>
  )
  const done = (x: SearchState) => {
    onClose()
    onApply(x)
  }
  return (
    <Sheet
      open
      title="Filtr"
      onClose={onClose}
      footer={
        <>
          <Btn kind="outline" label="Tozalash" grow onPress={() => done(parseSearch({ q: s.q, tur: s.tur, view: s.view }))} />
          <Btn label="Natijalarni ko‘rsatish" grow={2} onPress={() => done({ ...st, n: 24 })} />
        </>
      }
    >
      {h('Saralash')}
      {chips(Object.entries(SORT_LABEL) as [SearchState['saralash'], string][], st.saralash, (saralash) => set({ saralash }))}
      {h('Kategoriya')}
      <Select title="Kategoriya" value={st.k} options={[{ value: '', label: 'Barcha kategoriyalar' }, ...CATEGORIES.map((c) => ({ value: c.id, label: c.name }))]} onChange={(k) => set({ k })} />
      {h('Narx, so‘m')}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <MoneyInput placeholder="Eng kam" accessibilityLabel="Eng kam narx" value={st.min} onChange={(min) => set({ min })} style={{ flex: 1, minWidth: 0 }} />
        <MoneyInput placeholder="Eng ko‘p" accessibilityLabel="Eng ko‘p narx" value={st.max} onChange={(max) => set({ max })} style={{ flex: 1, minWidth: 0 }} />
      </View>
      {h('Masofa')}
      {chips([1, 3, 5, 10, 0].map((k) => [k, k ? `${k} km` : 'Barcha']), st.km, (km) => set({ km }))}
      {h('Reyting')}
      {chips([0, 4, 4.5].map((r) => [r, r ? `★ ${String(r).replace('.', ',')}+` : 'Istalgan']), st.reyting, (reyting) => set({ reyting }))}
      <View style={{ marginTop: 18, gap: 16 }}>
        {TOGGLES.map(([key, t, sub]) => (
          <SwitchRow key={key} on={st[key]} label={t} sub={sub} onChange={(on) => set({ [key]: on })} />
        ))}
      </View>
    </Sheet>
  )
}
