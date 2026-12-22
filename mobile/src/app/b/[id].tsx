import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { dateLong, km, money, phonePretty, ratingText } from '@shared/format'
import { hoursText, openState } from '@shared/hours'
import { call, go, needLogin, route, share } from '@/lib/actions'
import { post, useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Grid, ReviewCard } from '@/ui/cards'
import { Avatar, Btn, Card, Dot, Empty, Grad, H1, HRow, Icon, KV, Muted, Pic, Stars, T, type IconName } from '@/ui/core'
import { Tabs } from '@/ui/form'
import { MapView } from '@/ui/map'
import { BigTile, PromoCard, useOpenChat } from '@/ui/parts'
import { CBtn, Gate, Screen, TopBack } from '@/ui/screen'
import { toast } from '@/ui/toast'

const Info = ({ icon, label }: { icon?: IconName; label: string }) => (
  <View style={{ height: 32, paddingHorizontal: 11, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
    {icon && <Icon name={icon} size={14} color={C.ink2} />}
    <T s={13} w={700} c={C.ink2}>
      {label}
    </T>
  </View>
)

export default function Business() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>()
  const q = useApi('business', `businesses/${id}`)
  const { token } = useStore()
  const meId = useApi('me', token ? 'me' : null).data?.me.id
  const chat = useOpenChat(`/b/${id}`)
  const [follow, setFollow] = useState<boolean | null>(null)
  const [phone, setPhone] = useState(false)
  const d = q.data
  const b = d?.business
  const top = <TopBack>{d && b && <CBtn white round icon="share" label="Ulashish" onPress={() => share(b.name, `${b.name} — ${b.category}`, d.url, { businessId: b.id })} />}</TopBack>
  if (!d || !b)
    return (
      <Screen nav={null} top={top}>
        <Gate q={q} />
      </Screen>
    )
  const products = d.items.filter((c) => c.kind === 'product')
  const services = d.items.filter((c) => c.kind === 'service')
  const tabs = [
    ...(products.length || !services.length ? [{ value: 'mahsulotlar', label: 'Mahsulotlar', n: products.length }] : []),
    ...(services.length ? [{ value: 'xizmatlar', label: 'Xizmatlar', n: services.length }] : []),
    { value: 'izohlar', label: 'Izohlar', n: b.reviews },
    { value: 'malumot', label: 'Ma’lumot' },
  ]
  const active = tabs.some((t) => t.value === tab) ? tab! : products.length ? 'mahsulotlar' : services.length ? 'xizmatlar' : 'malumot'
  const open = openState(b)
  const following = follow ?? d.following
  const list = active === 'mahsulotlar' ? products : services
  const toggle = async () => {
    if (needLogin(`/b/${b.id}`)) return
    const next = !following
    setFollow(next)
    const r = await post('follow', { id: b.id, on: next })
    if (!r.ok) {
      setFollow(!next)
      toast(r.error)
    } else toast(next ? 'Kuzatyapsiz — aksiyalar haqida xabar beramiz' : 'Kuzatish to‘xtatildi')
  }
  return (
    <Screen nav={null} query={q} top={top}>
      <Grad style={{ marginHorizontal: -16, marginTop: -18, height: 150, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: 8, bottom: -6, flexDirection: 'row' }}>
          {d.items
            .filter((c) => c.photo)
            .slice(0, 3)
            .map((c) => (
              <Pic key={c.id} uri={c.photo} style={{ width: 110, height: 110, borderRadius: 18, borderWidth: 3, borderColor: 'rgba(255,255,255,0.7)', marginLeft: 8 }} />
            ))}
        </View>
      </Grad>
      <View style={{ marginTop: -46, alignSelf: 'flex-start' }}>
        <Avatar name={b.name} color={b.color} uri={b.logo_url} size="xl" />
      </View>
      <H1 mt={12}>{b.name}</H1>
      <T c={C.muted} mt={4}>
        {b.category}
      </T>
      <HRow wrap style={{ marginTop: 8 }}>
        {b.reviews > 0 && (
          <>
            <Stars n={b.rating || 0} size={14} />
            <T s={13} w={800}>
              {ratingText(b.rating)} <T s={13} c={C.muted}>{`(${b.reviews} ta izoh)`}</T>
            </T>
          </>
        )}
        <Muted>{km(b.dist)}</Muted>
      </HRow>
      <HRow wrap gap={6} style={{ marginTop: 6 }}>
        <Dot on={open.open} />
        <T s={13} w={700} c={open.open ? C.green : C.muted}>
          {open.label}
        </T>
        <Muted style={{ flexShrink: 1 }}>· {b.address}</Muted>
      </HRow>
      <HRow style={{ marginTop: 16 }}>
        <BigTile icon="phone" label="Qo‘ng‘iroq" off={!b.phone || d.owner} onPress={() => (b.phone && !d.owner ? call(b.phone, b.id) : toast(d.owner ? 'Bu sizning biznesingiz' : 'Telefon raqami ko‘rsatilmagan'))} />
        {d.owner ? <BigTile icon="pencil" label="Tahrirlash" href="/biznes/malumot" /> : <BigTile icon="chat" label="Chat" onPress={() => (b.is_sample ? toast('Namuna biznes — chat o‘chiq') : chat.open({ businessId: b.id }))} />}
        <BigTile icon="nav" label="Yo‘nalish" onPress={() => route(b.lat, b.lng, b.id)} />
        {d.owner ? <BigTile icon="dash" label="Panel" on href="/biznes" /> : <BigTile icon={following ? 'check' : 'plus'} label={following ? 'Kuzatyapsiz' : 'Kuzatish'} on={!following} onPress={toggle} />}
      </HRow>
      <HRow wrap style={{ marginTop: 14 }}>
        {b.delivery && <Info icon="truck" label="Yetkazib berish" />}
        <Info icon="clock" label={hoursText(b)} />
        <Info icon="users" label={`${d.followers} kuzatuvchi`} />
        {b.is_sample && <Info label="Namuna" />}
      </HRow>
      {d.promo && (
        <View style={{ marginTop: 16 }}>
          <PromoCard promo={d.promo} />
        </View>
      )}
      <View style={{ height: 20 }} />
      <Tabs items={tabs} value={active} onChange={(t) => router.setParams({ tab: t })} />

      {(active === 'mahsulotlar' || active === 'xizmatlar') && (list.length ? <Grid items={list} /> : <Empty icon="box" title={active === 'mahsulotlar' ? 'Mahsulotlar yo‘q' : 'Xizmatlar yo‘q'} text="Bu biznes hali e’lon joylamagan." />)}
      {active === 'izohlar' && (
        <>
          {!d.owner && !b.is_sample && d.items[0] && <Btn kind="outline" block icon="star" label="Baho qoldirish" style={{ marginBottom: 12 }} onPress={() => needLogin(`/baho?b=${b.id}`) || go(`/baho?b=${b.id}`)} />}
          {d.reviews.length ? d.reviews.map((r) => <ReviewCard key={r.id} r={r} bizName={b.name} meId={meId} />) : <Empty icon="star" title="Hali izoh yo‘q" text="Bu biznesdan xarid qilgan bo‘lsangiz, tajribangiz bilan bo‘lishing." />}
        </>
      )}
      {active === 'malumot' && (
        <>
          <Card>
            {b.about ? <T selectable>{b.about}</T> : null}
            <KV k="Manzil" v={b.address} />
            <KV k="Ish vaqti" v={hoursText(b)} />
            {b.delivery && <KV k="Yetkazib berish" v={[b.delivery_fee != null ? (b.delivery_fee > 0 ? `${money(b.delivery_fee)} so‘m` : 'bepul') : null, b.delivery_eta, b.delivery_area].filter(Boolean).join(' · ') || 'Bor'} />}
            <KV k="Cho‘ntakcha’da" v={`${dateLong(b.created_at)}dan beri`} last />
            <HRow gap={10} style={{ marginTop: 12 }}>
              <Btn icon="nav" label="Yo‘nalish" grow onPress={() => route(b.lat, b.lng, b.id)} />
              {b.phone && !d.owner && <Btn kind="outline" icon="phone" grow label={phone ? phonePretty(b.phone) : 'Raqamni ko‘rish'} onPress={() => (phone ? call(b.phone!, b.id) : setPhone(true))} />}
            </HRow>
          </Card>
          <View style={{ height: 300, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.line, marginTop: 12 }}>
            <MapView points={[{ id: b.id, lat: b.lat, lng: b.lng, label: b.name, tone: 'biz' }]} center={b} zoom={16} interactive={false} />
          </View>
        </>
      )}
    </Screen>
  )
}
