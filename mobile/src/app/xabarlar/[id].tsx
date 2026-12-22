import { useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, FlatList, ScrollView, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { addDays, dayLong, hm, money, tkDate } from '@shared/format'
import type { Json, Msg } from '@shared/types'
import { call, route } from '@/lib/actions'
import { get, markStale, post, useApi, type Api } from '@/lib/api'
import { askPush } from '@/lib/push'
import { useStore } from '@/lib/store'
import { C, FONT, MAX_W } from '@/lib/theme'
import { Avatar, Grad, Icon, List, Muted, Note, Pic, Press, Row, T } from '@/ui/core'
import { kbProps, Sheet, useBottomInset } from '@/ui/form'
import { ChatReport } from '@/ui/parts'
import { Rise } from '@/ui/motion'
import { CBtn, Gate, LoginNeeded, Screen, TopBack } from '@/ui/screen'
import { toast } from '@/ui/toast'

type M = Json<Msg> & { pending?: boolean }
const QUICK = {
  buyer: ['Hali bormi?', 'Oxirgi narxi qancha?', 'Yetkazib berasizmi?', 'Qachongacha ochiqsiz?'],
  seller: ['Ha, bor', 'Bugun kelishingiz mumkin', 'Yetkazib beramiz', 'Afsuski, tugagan'],
}
const dayLabel = (k: string) => (k === tkDate() ? 'Bugun' : k === addDays(tkDate(), -1) ? 'Kecha' : dayLong(k))

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { token } = useStore()
  const q = useApi('chat', token ? `chats/${id}` : null)
  if (q.data) return <Chat key={id} id={id} d={q.data} reload={q.reload} />
  return (
    <Screen nav={null} top={<TopBack fallback="/xabarlar" />}>
      {token ? <Gate q={q} /> : <LoginNeeded next={`/xabarlar/${id}`} icon="chat" text="Suhbatni ko‘rish uchun kiring." />}
    </Screen>
  )
}

function Chat({ id, d, reload }: { id: string; d: Api['chat']; reload: () => Promise<void> }) {
  const ins = useSafeAreaInsets()
  const bottom = useBottomInset()
  const seller = d.role === 'seller'
  const [extra, setExtra] = useState<M[]>([])
  const [blocked, setBlocked] = useState(d.blocked)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [menu, setMenu] = useState<null | 'menu' | 'report'>(null)
  // Server yuborgan xabarlar + shu ekranda kelganlari (takrorlanmasin), kutilayotganlari oxirida.
  const msgs = useMemo(() => {
    const m = new Map<number, M>()
    for (const x of [...d.messages, ...extra]) m.set(x.id, x)
    return [...m.values()].sort((a, b) => Number(b.pending ?? 0) - Number(a.pending ?? 0) || (a.pending ? a.id - b.id : b.id - a.id))
  }, [d.messages, extra])
  const last = useRef(0)
  useEffect(() => {
    last.current = Math.max(last.current, ...msgs.map((m) => (m.pending ? 0 : m.id)))
  }, [msgs])

  useEffect(() => {
    let stop = false
    let running = false
    const poll = async () => {
      if (stop || running || AppState.currentState !== 'active') return
      running = true
      try {
        const r = await get<Api['messages']>(`chats/${id}/messages?after=${last.current}`)
        if (stop) return
        setBlocked(r.blocked)
        if (r.messages.length) {
          setExtra((x) => [...x, ...r.messages])
          markStale()
        }
      } catch {
      } finally {
        running = false
      }
    }
    const iv = setInterval(poll, 3000)
    const sub = AppState.addEventListener('change', (s) => s === 'active' && poll())
    return () => {
      stop = true
      clearInterval(iv)
      sub.remove()
    }
  }, [id])

  const send = useCallback(
    async (body: string) => {
      const t = body.trim()
      if (!t || sending) return
      setSending(true)
      const tmp: M = { id: -Date.now(), from_seller: seller, body: t, created_at: new Date().toISOString(), listing_id: null, pending: true }
      setExtra((x) => [...x, tmp])
      setText('')
      const r = await post<{ message: Json<Msg> }>(`chats/${id}/send`, { text: t })
      setSending(false)
      setExtra((x) => [...x.filter((m) => m.id !== tmp.id), ...(r.ok ? [r.message] : [])])
      if (!r.ok) {
        setText(t)
        toast(r.error)
        reload()
      } else askPush()
    },
    [id, seller, sending, reload],
  )

  const block = async () => {
    const r = await post(`chats/${id}/block`, { on: !blocked })
    setMenu(null)
    toast(r.ok ? (blocked ? 'Blokdan chiqarildi' : 'Bloklandi — endi u sizga yoza olmaydi') : r.error)
    if (r.ok) setBlocked(blocked ? null : 'me')
  }

  return (
    <Screen
      nav={null}
      fixed
      style={{ padding: 0 }}
      top={
        <TopBack fallback="/xabarlar">
          {!seller && d.phone ? <CBtn white round icon="phone" label="Qo‘ng‘iroq qilish" onPress={() => call(d.phone!, d.business_id)} /> : null}
          {!seller && <CBtn white round icon="nav" label="Yo‘nalish" onPress={() => route(d.lat, d.lng, d.business_id)} />}
        </TopBack>
      }
    >
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 14 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 12 }}>
            <Press disabled={seller} href={seller ? undefined : `/b/${d.business_id}`} accessibilityLabel={d.title} style={{ flex: 1, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar name={d.name} color={d.color} uri={d.logo} person={seller} />
              <View style={{ flex: 1 }}>
                <T s={17} w={800} numberOfLines={1}>
                  {d.title}
                </T>
                <T s={13} w={d.online?.open ? 700 : 500} c={d.online?.open ? C.green : C.muted}>
                  {seller ? 'Xaridor · raqami yashirin' : d.online?.label || ''}
                </T>
              </View>
            </Press>
            <Press onPress={() => setMenu('menu')} accessibilityLabel="Amallar" hitSlop={8} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="more" color={C.link} />
            </Press>
          </View>
          {d.listing && (
            <Press href={`/e/${d.listing.id}`} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, marginBottom: 8 }}>
              {d.listing.photo ? <Pic uri={d.listing.photo} style={{ width: 44, height: 44, borderRadius: 10 }} /> : null}
              <View style={{ flex: 1, minWidth: 0 }}>
                <T s={14} w={700} numberOfLines={1}>
                  {d.listing.title}
                </T>
                <Muted>
                  {d.listing.price != null ? money(d.listing.price) : ''} {d.listing.unit}
                </Muted>
              </View>
              <Icon name="chev" size={18} />
            </Press>
          )}
        </View>
        <FlatList
          {...kbProps}
          inverted={msgs.length > 0}
          data={msgs}
          keyExtractor={(m) => String(m.id)}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}
          ListEmptyComponent={
            <Muted center style={{ paddingVertical: 24 }}>
              Salom yozing — sotuvchi odatda tez javob beradi.
            </Muted>
          }
          renderItem={({ item: m, index }) => {
            const mine = seller === m.from_seller
            const day = tkDate(m.created_at)
            const older = msgs[index + 1]
            const c = mine ? '#fff' : C.ink
            const Box = m.pending ? Rise : View
            return (
              <Box>
                {(!older || tkDate(older.created_at) !== day) && (
                  <View style={{ alignSelf: 'center', backgroundColor: C.grey, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, marginTop: 6, marginBottom: 10 }}>
                    <T s={12} w={700} c={C.muted}>
                      {dayLabel(day)}
                    </T>
                  </View>
                )}
                <View style={[{ maxWidth: '82%', borderRadius: 18, paddingTop: 10, paddingBottom: 6, paddingHorizontal: 14 }, mine ? { backgroundColor: C.link, alignSelf: 'flex-end', borderBottomRightRadius: 6, opacity: m.pending ? 0.6 : 1 } : { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, alignSelf: 'flex-start', borderBottomLeftRadius: 6 }]}>
                  <T lh={21} c={c} selectable>
                    {m.body}
                  </T>
                  <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center', alignSelf: 'flex-end', opacity: 0.7, marginTop: 3 }}>
                    <T s={11} c={c}>
                      {hm(m.created_at)}
                    </T>
                    {mine && <Icon name={m.pending ? 'clock' : 'checks'} size={14} color={c} />}
                  </View>
                </View>
              </Box>
            )
          }}
        />
        {blocked ? (
          <Note tone="amber" icon="ban" style={{ margin: 16, marginBottom: 16 + ins.bottom }}>
            {blocked === 'me' ? 'Siz bu suhbatni bloklagansiz. Yozish uchun “⋯” tugmasidan blokdan chiqaring.' : 'Suhbatdosh xabarlarni yopib qo‘ygan.'}
          </Note>
        ) : (
          <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 8 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {QUICK[d.role].map((t) => (
              <Press key={t} onPress={() => send(t)} disabled={sending} style={{ height: 38, borderRadius: 19, borderWidth: 1, borderColor: C.tint2, backgroundColor: '#fff', paddingHorizontal: 14, justifyContent: 'center' }}>
                <T s={13.5} w={700} c={C.link}>
                  {t}
                </T>
              </Press>
            ))}
          </ScrollView>
        )}
      </View>
      {!blocked && (
        <View style={{ backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row', gap: 10, alignItems: 'flex-end', paddingTop: 10, paddingHorizontal: 12, paddingBottom: 10 + bottom }}>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            maxLength={2000}
            placeholder="Xabar yozing…"
            placeholderTextColor={C.ph}
            accessibilityLabel="Xabar"
            style={{ flex: 1, minHeight: 46, maxHeight: 140, borderRadius: 23, borderWidth: 1, borderColor: C.line3, backgroundColor: C.bg, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 11, fontSize: 16, fontFamily: FONT[500], color: C.ink, outlineWidth: 0 }}
          />
          <Press onPress={() => send(text)} disabled={sending || !text.trim()} accessibilityLabel="Yuborish" style={{ opacity: sending || !text.trim() ? 0.5 : 1 }}>
            <Grad style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="send" color="#fff" />
            </Grad>
          </Press>
        </View>
      )}
      <Sheet open={menu === 'menu'} title="Suhbat" onClose={() => setMenu(null)}>
        <List>
          <Row first icon="flag" tone="amber" title="Shikoyat qilish" onPress={() => setMenu('report')} />
          {blocked !== 'them' && <Row icon="ban" danger title={blocked ? 'Blokdan chiqarish' : 'Bloklash'} onPress={block} />}
        </List>
      </Sheet>
      {menu === 'report' && <ChatReport id={id} onClose={() => setMenu(null)} />}
    </Screen>
  )
}
