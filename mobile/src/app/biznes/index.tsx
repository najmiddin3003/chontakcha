import { View } from 'react-native'
import { isoWeekday, money, relShort } from '@shared/format'
import { openState } from '@shared/hours'
import { useApi, type Api } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Avatar, BadgeN, Btn, Card, Checklist, Dot, Grad, H1, H2, HRow, Icon, List, Muted, Pic, Press, Row, SecHead, T, Tile } from '@/ui/core'
import { ConfirmAll } from '@/ui/confirm-prices'
import { Promo } from '@/ui/promo'
import { CBtn, Gate, Screen, TopBack } from '@/ui/screen'
import { subText, useSellerGate } from '@/ui/seller'
import { router } from 'expo-router'

const DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']

export default function Panel() {
  const { token } = useStore()
  const gate = useSellerGate('/biznes')
  const q = useApi('panel', token ? 'seller/panel' : null)
  if (gate || !q.data)
    return (
      <Screen top={<TopBack />} title="Biznes paneli">
        {gate ?? (q.data === null ? <Landing /> : <Gate q={q} />)}
      </Screen>
    )
  return (
    <Screen
      nav="seller"
      query={q}
      top={
        <HRow>
          <CBtn white icon="swap" label="Xaridor rejimi" onPress={() => router.dismissTo('/')} />
          <View style={{ flex: 1 }} />
          <CBtn icon="bell" label="Bildirishnomalar" href="/bildirishnomalar">
            <BadgeN n={q.data.counts.notifs} style={{ position: 'absolute', top: -5, right: -5, borderWidth: 2, borderColor: '#fff' }} />
          </CBtn>
        </HRow>
      }
    >
      <Body d={q.data} />
    </Screen>
  )
}

function Landing() {
  return (
    <>
      <Promo hasBiz={false} title="Do‘koningizni yaqin atrofdagi xaridorlarga ko‘rsating" action="Birinchi e’lonni joylash" />
      <Card style={{ marginTop: 12 }}>
        <T w={700}>Biznes sahifangizda nimalar bor</T>
        <Checklist items={['Cheksiz e’lon joylash', 'Biznes profili va xaritada belgi', 'Chat, baho va izohlar', 'Ko‘rish, qo‘ng‘iroq va yo‘nalish statistikasi', 'Kuzatuvchilarga aksiya yuborish']} />
      </Card>
    </>
  )
}

function Delta({ cur, prev }: { cur: number; prev: number }) {
  const p = prev ? Math.round(((cur - prev) / prev) * 100) : 0
  const c = (!prev && cur) || p > 0 ? C.green : p < 0 ? C.redText : C.muted
  return (
    <HRow gap={3}>
      {p !== 0 && <Icon name={p > 0 ? 'trendup' : 'trend'} size={14} color={c} />}
      <T s={12.5} w={800} c={c}>
        {!prev ? (cur ? 'yangi' : '—') : `${p > 0 ? '+' : ''}${p}%`}
      </T>
    </HRow>
  )
}

function Body({ d }: { d: NonNullable<Api['panel']> }) {
  const { biz: b, stats: st, todo, top } = d
  const open = openState(b)
  const sub = subText(d.sub)
  const max = Math.max(1, ...st.days.map((x) => x.views))
  return (
    <>
      <HRow gap={12}>
        <Avatar name={b.name} color={b.color} uri={b.logo_url} size="lg" />
        <View style={{ flex: 1 }}>
          <HRow>
            <H1 s={22} numberOfLines={1} style={{ flexShrink: 1 }}>
              {b.name}
            </H1>
            <View style={{ height: 20, paddingHorizontal: 7, borderRadius: 6, backgroundColor: C.navy, justifyContent: 'center' }}>
              <T s={10.5} w={800} ls={0.6} c="#fff" lh={14}>
                BUSINESS
              </T>
            </View>
          </HRow>
          <HRow gap={6} style={{ marginTop: 4 }}>
            <Dot on={open.open} />
            <T s={13} w={700} c={open.open ? C.green : C.muted}>
              {open.label}
            </T>
          </HRow>
        </View>
      </HRow>

      <Card href="/biznes/obuna" style={[{ flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 16 }, sub.tone === 'red' ? { backgroundColor: C.redTint, borderColor: '#f3caca' } : sub.tone === 'amber' ? { backgroundColor: C.amberTint, borderColor: '#f6deb0' } : null]}>
        <Tile icon={sub.tone === 'red' ? 'eyeoff' : 'clock'} tone={sub.tone} />
        <View style={{ flex: 1 }}>
          <T w={700}>{sub.title}</T>
          {sub.text ? <Muted>{sub.text}</Muted> : null}
        </View>
        <Icon name="chev" />
      </Card>
      <Card style={{ marginTop: 12 }}>
        <HRow gap={12} style={{ alignItems: 'flex-start' }}>
          <Tile icon="checkc" tone="green" />
          <View style={{ flex: 1 }}>
            <T w={700}>Narxlar hali to‘g‘rimi?</T>
            <Muted>
              {todo.active} ta faol e’lon{todo.oldest ? ` · eng eski tasdiq: ${relShort(todo.oldest)}` : ''}
              {todo.stale ? <T s={13} w={700} c={C.redText}>{` · ${todo.stale} tasi 3 kundan eski`}</T> : null}
            </Muted>
          </View>
        </HRow>
        <HRow gap={10} style={{ marginTop: 12 }}>
          <ConfirmAll sm grow={1.35} />
          <Btn kind="outline" sm grow label="O‘zgartirish" href="/biznes/narxlar" />
        </HRow>
      </Card>

      <H2 mt={28} style={{ marginBottom: 14 }}>
        Oxirgi 7 kun
      </H2>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {(
          [
            ['eye', 'Ko‘rishlar', st.views, st.prev.views],
            ['phone', 'Qo‘ng‘iroqlar', st.calls, st.prev.calls],
            ['nav', 'Yo‘nalishlar', st.routes, st.prev.routes],
            ['chat', 'Chatlar', st.chats, st.prev.chats],
          ] as const
        ).map(([ic, l, cur, prev]) => (
          <View key={l} accessible style={{ flexGrow: 1, flexBasis: '45%', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 14 }}>
            <HRow between>
              <Tile icon={ic} size={36} r={10} />
              <Delta cur={cur} prev={prev} />
            </HRow>
            <T s={26} w={800} mt={10}>
              {money(cur)}
            </T>
            <T s={13} w={600} c={C.muted}>
              {l}
            </T>
          </View>
        ))}
      </View>
      <Card style={{ marginTop: 12 }}>
        <T w={700}>Ko‘rishlar · 7 kun</T>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 160, paddingTop: 22 }}>
          {st.days.map((x, i) => {
            const now = i === st.days.length - 1
            const c = now ? C.ink : C.muted
            const h = Math.max(4, Math.round((x.views / max) * 90))
            return (
              <View key={x.day} accessible accessibilityLabel={`${DAYS[isoWeekday(x.day) - 1]}: ${x.views} ko‘rish`} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <T s={11.5} w={now ? 800 : 700} c={c}>
                  {x.views}
                </T>
                <View style={{ width: '100%', maxWidth: 38, height: h, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: C.tint2, overflow: 'hidden' }}>{now && <Grad style={{ flex: 1 }} />}</View>
                <T s={11.5} w={now ? 800 : 700} c={c}>
                  {DAYS[isoWeekday(x.day) - 1]}
                </T>
              </View>
            )
          })}
        </View>
      </Card>

      <H2 mt={28} style={{ marginBottom: 12 }}>
        Bugungi ishlar
      </H2>
      <List>
        {(
          [
            ['/biznes/bandlar', 'cal', 'Yangi band so‘rovlari', todo.bookings],
            ['/biznes/izohlar', 'star', 'Javobsiz izohlar', todo.reviews],
            ['/biznes/xabarlar', 'chat', 'O‘qilmagan xabarlar', todo.msgs],
          ] as const
        ).map(([href, icon, title, n], i) => (
          <Row key={href} first={!i} href={href} icon={icon} title={title} end={n ? <BadgeN n={n} /> : <Muted>0</Muted>} />
        ))}
      </List>

      <SecHead title="Eng ko‘p ko‘rilgan" href="/biznes/elonlar" more="E’lonlar" style={{ marginTop: 28 }} />
      {top.length ? (
        <List>
          {top.map((l, i) => (
            <Press key={l.id} href={`/e/${l.id}`} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2 }}>
              {l.photo ? <Pic uri={l.photo} style={{ width: 52, height: 52, borderRadius: 12 }} /> : <Tile icon="image" size={52} />}
              <View style={{ flex: 1, minWidth: 0 }}>
                <T s={15.5} w={700} numberOfLines={1}>
                  {l.title}
                </T>
                <Muted>
                  {l.views} ko‘rish · {l.saves} saqlash
                </Muted>
              </View>
            </Press>
          ))}
        </List>
      ) : (
        <Card style={{ alignItems: 'center' }}>
          <T c={C.muted}>Hali e’lon yo‘q.</T>
          <Btn sm label="E’lon qo‘shish" href="/biznes/elon/yangi" style={{ marginTop: 12 }} />
        </Card>
      )}
      <HRow gap={10} style={{ marginTop: 20 }}>
        <Btn kind="soft" grow icon="megaphone" label="Aksiya joylash" href="/biznes/aksiyalar" />
        <Btn kind="outline" grow icon="store" label="Biznes profili" href={`/b/${b.id}`} />
      </HRow>
      <List style={{ marginTop: 16 }}>
        <Row first href="/biznes/malumot" icon="pencil" title="Biznes ma’lumotlari" sub="Nomi, manzil, ish vaqti, logo" />
        <Row href="/biznes/obuna" icon="wallet" title="Obuna" sub={sub.text || undefined} />
      </List>
    </>
  )
}
