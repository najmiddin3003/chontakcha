import { usePathname } from 'expo-router'
import { useState } from 'react'
import { Animated, ScrollView, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { ago, km, money, shortName } from '@shared/format'
import type { BizCard, Card as CardT, Json, Review } from '@shared/types'
import { needLogin } from '@/lib/actions'
import { post } from '@/lib/api'
import { C, MAX_W } from '@/lib/theme'
import { Avatar, Icon, LinkBtn, Muted, OpenTag, Pic, Press, Price, Rating, Stars, T, Tag } from './core'
import { isCalm, Rise, useAnim } from './motion'
import { toast } from './toast'

export type Item = Json<CardT>
export type Biz = Json<BizCard>

export function Fav({ id, on, large, flat }: { id: string; on: boolean; large?: boolean; flat?: boolean }) {
  // `own` — foydalanuvchi shu yerda bosgani; server yangi holat qaytarsa, o‘shanisi ustun.
  const [own, setOwn] = useState<{ on: boolean; base: boolean } | null>(null)
  const path = usePathname()
  const fav = own && own.base === on ? own.on : on
  const d = large ? 44 : flat ? 32 : 36
  const pop = useAnim(1)
  return (
    <Press
      accessibilityLabel={fav ? 'Saqlanganlardan olib tashlash' : 'Saqlash'}
      accessibilityState={{ selected: fav }}
      hitSlop={8}
      style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', boxShadow: flat ? undefined : '0 1px 6px rgba(14,20,51,0.14)' }}
      onPress={async () => {
        if (needLogin(path)) return
        setOwn({ on: !fav, base: on })
        if (!fav && !isCalm()) {
          pop.setValue(0.5)
          Animated.spring(pop, { toValue: 1, speed: 14, bounciness: 18, useNativeDriver: true }).start()
        }
        const r = await post('favorite', { id, on: !fav })
        if (!r.ok) {
          setOwn({ on: fav, base: on })
          toast(r.error)
        } else if (!fav) toast('Saqlanganlarga qo‘shildi')
      }}
    >
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Icon name="heart" size={19} color={fav ? '#e5484d' : C.ink} fill={fav ? '#e5484d' : 'none'} />
      </Animated.View>
    </Press>
  )
}

function ImgBadge({ c, group }: { c: Item; group?: boolean }) {
  if (!c.available) return <Tag tone="dark" label="Tugagan" />
  if (c.cheapest) return <Tag tone="solidgreen" icon="trend" label={`Eng arzon${group && c.gcount > 1 ? ` · ${c.gcount} do‘kon` : ''}`} />
  if (c.best) return <Tag tone="white" fg={C.link} icon="thumb" label="Eng foydali" />
  if (c.booking) return <Tag tone="white" icon="cal" label="Band qilish" />
  if (c.delivery) return <Tag tone="white" icon="truck" label="Yetkaziladi" />
  return null
}

export function ProductCard({ c, group, style }: { c: Item; group?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <Press href={`/e/${c.id}`} accessibilityLabel={`${c.title}, ${money(c.price)} ${c.unit}, ${c.biz_name}`}>
        <View style={{ aspectRatio: 1, borderRadius: 18, overflow: 'hidden', backgroundColor: C.grey, alignItems: 'center', justifyContent: 'center' }}>
          {c.photo ? <Pic uri={c.photo} style={{ width: '100%', height: '100%', opacity: c.available ? 1 : 0.55 }} /> : <Icon name="image" size={32} color="#9aa3b5" />}
          {c.is_sample && <Tag tone="dark" label="Namuna" style={{ position: 'absolute', left: 8, top: 8 }} />}
          <View style={{ position: 'absolute', left: 8, right: 8, bottom: 8 }}>
            <ImgBadge c={c} group={group} />
          </View>
        </View>
        <View style={{ marginTop: 10 }}>
          <Price value={c.price} unit={c.unit} cheap={c.cheapest} />
        </View>
        {c.price_old && c.price_old > c.price ? (
          <T s={12.5} w={600} c={C.muted} mt={2} numberOfLines={1}>
            <T s={12.5} w={600} c={C.muted} strike>
              {money(c.price_old)}
            </T>
            <T s={12.5} w={600} c={C.green}>{`  ↓ ${money(c.price_old - c.price)}`}</T>
          </T>
        ) : null}
        <T s={14} w={600} c={C.ink2} mt={3} numberOfLines={1}>
          {c.title}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
          <Icon name="pin" size={14} color={C.muted} />
          <Muted s={12.5} numberOfLines={1} grow>
            {km(c.dist)} · {c.biz_name}
          </Muted>
        </View>
      </Press>
      <View style={{ position: 'absolute', right: 8, top: 8 }}>
        <Fav id={c.id} on={c.fav} />
      </View>
    </View>
  )
}

/** 2 ustunli to‘r (planshetda 3). */
export function Grid({ items }: { items: Item[] }) {
  const { width } = useWindowDimensions()
  const cols = width >= 640 ? 3 : 2
  const w = (Math.min(width, MAX_W) - 32 - 12 * (cols - 1)) / cols
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 16 }}>
      {items.map((c, i) => (
        <Rise key={c.id} i={i} style={{ width: Math.floor(w) }}>
          <ProductCard c={c} />
        </Rise>
      ))}
    </View>
  )
}

export function HScroll({ items, group }: { items: Item[]; group?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }} snapToInterval={176} decelerationRate="fast">
      {items.map((c, i) => (
        <Rise key={c.id} i={i} style={{ width: 164 }}>
          <ProductCard c={c} group={group} />
        </Rise>
      ))}
    </ScrollView>
  )
}

export function RowCard({ c }: { c: Item }) {
  return (
    <Rise style={{ marginBottom: 10 }}>
      <Press href={`/e/${c.id}`} style={{ flexDirection: 'row', gap: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 12 }}>
        <View style={{ width: 104, height: 104, borderRadius: 14, overflow: 'hidden', backgroundColor: C.grey }}>
          <Pic uri={c.photo} style={{ width: 104, height: 104 }} />
          {c.is_sample && <Tag small tone="dark" label="Namuna" style={{ position: 'absolute', left: 6, top: 6 }} />}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T w={700} numberOfLines={1} style={{ marginRight: 30 }}>
            {c.title}
          </T>
          <View style={{ marginTop: 2 }}>
            <Price value={c.price} unit={c.unit} cheap={c.cheapest} s={19} />
          </View>
          <Muted mt={3} numberOfLines={1}>
            {c.biz_name}
            {c.reviews > 0 && c.rating != null ? ` · ★ ${c.rating.toFixed(1).replace('.', ',')}` : ''} · {km(c.dist)}
          </Muted>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {!c.available && <Tag tone="dark" label="Tugagan" />}
            {c.cheapest && <Tag tone="solidgreen" icon="trend" label="Eng arzon" />}
            {c.best && <Tag tone="blue" icon="thumb" label="Eng foydali" />}
            <OpenTag open={c.openState.open} label={c.openState.label} compact={c.openState.open} />
            {c.delivery && <Tag icon="truck" label="Yetkaziladi" />}
            {c.booking && <Tag tone="blue" icon="cal" label="Band qilish" />}
          </View>
        </View>
      </Press>
      <View style={{ position: 'absolute', right: 10, top: 10 }}>
        <Fav id={c.id} on={c.fav} flat />
      </View>
    </Rise>
  )
}

export function BizRow({ b, style }: { b: Biz; style?: StyleProp<ViewStyle> }) {
  return (
    <Press href={`/b/${b.id}`} style={[{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 14 }, style]}>
      <Avatar name={b.name} color={b.color} uri={b.logo_url} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T s={15.5} w={800} numberOfLines={1}>
          {b.name}
        </T>
        <Muted numberOfLines={1}>{b.category}</Muted>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 6 }}>
          {b.reviews > 0 && <Rating value={b.rating} count={b.reviews} />}
          <Muted>{km(b.dist)}</Muted>
          <OpenTag open={b.openState.open} label={b.openState.label} compact />
          {b.is_sample && <Tag label="Namuna" />}
        </View>
      </View>
    </Press>
  )
}

export function ReviewCard({ r, bizName, meId }: { r: Json<Review>; bizName: string; meId?: string }) {
  const [sent, setSent] = useState(false)
  return (
    <View style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 16, marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Avatar name={r.name} size="sm" person />
        <View style={{ flex: 1 }}>
          <T w={700}>{shortName(r.name)}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Muted>{ago(r.created_at)} ·</Muted>
            <Stars n={r.rating} size={13} />
          </View>
        </View>
        {meId && meId !== r.user_id && !sent ? (
          <LinkBtn
            icon="flag"
            c={C.muted}
            onPress={async () => {
              const x = await post('report/review', { id: r.id })
              if (x.ok) setSent(true)
              toast(x.ok ? 'Rahmat! Ma’muriyat tekshiradi.' : x.error)
            }}
          />
        ) : null}
      </View>
      {r.l_title ? <Muted mt={8}>{r.l_title}</Muted> : null}
      {r.body ? (
        <T s={14.5} c={C.ink2} mt={10}>
          {r.body}
        </T>
      ) : null}
      {r.photo_url ? <Pic uri={r.photo_url} style={{ width: 96, height: 96, borderRadius: 14, marginTop: 10 }} /> : null}
      {r.tags?.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {r.tags.map((t) => (
            <Tag key={t} tone="blue" label={t} />
          ))}
        </View>
      ) : null}
      {r.reply ? <Reply title={`${bizName} javobi`} text={r.reply} /> : null}
    </View>
  )
}

export const Reply = ({ title, text }: { title: string; text: string }) => (
  <View style={{ marginTop: 12, backgroundColor: C.tint, borderRadius: 14, padding: 12, paddingHorizontal: 14 }}>
    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 4 }}>
      <Icon name="store" size={16} color={C.link} />
      <T s={13} w={700} c={C.link}>
        {title}
      </T>
    </View>
    <T s={14}>{text}</T>
  </View>
)

/** Baholar yig‘indisi: o‘rtacha va 5→1 yulduz ustunlari. */
export function RatingSummary({ ratings, percent }: { ratings: number[]; percent?: boolean }) {
  const avg = ratings.reduce((s, r) => s + r, 0) / Math.max(1, ratings.length)
  return (
    <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 16 }}>
      <View style={{ alignItems: 'center' }}>
        <T s={42} w={800} lh={46} ls={-1}>
          {avg.toFixed(1).replace('.', ',')}
        </T>
        <Stars n={avg} />
        <Muted mt={4}>{ratings.length} ta baho</Muted>
      </View>
      <View style={{ flex: 1, gap: 5 }}>
        {[5, 4, 3, 2, 1].map((s) => {
          const n = ratings.filter((r) => r === s).length
          const p = Math.round((n / Math.max(1, ratings.length)) * 100)
          return (
            <View key={s} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <T s={12} w={700} c={C.muted} style={{ width: 10 }}>
                {s}
              </T>
              <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: C.grey, overflow: 'hidden' }}>
                <View style={{ width: `${p}%`, height: '100%', backgroundColor: C.amber, borderRadius: 4 }} />
              </View>
              <T s={12} w={700} c={C.muted} style={{ width: 34 }}>
                {percent ? `${p}%` : n}
              </T>
            </View>
          )
        })}
      </View>
    </View>
  )
}
