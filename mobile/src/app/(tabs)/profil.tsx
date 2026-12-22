import { View } from 'react-native'
import { phonePretty } from '@shared/format'
import { areaById } from '@shared/geo'
import { confirm, signOut } from '@/lib/actions'
import { useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { BadgeN, Btn, Empty, H1, HRow, Icon, List, Muted, Press, Row, T } from '@/ui/core'
import { Promo } from '@/ui/promo'
import { CBtn, Gate, Screen } from '@/ui/screen'

export default function Profile() {
  const { token, area } = useStore()
  const q = useApi('me', token ? 'me' : null)
  const d = q.data
  const help = (
    <List style={{ marginTop: 16 }}>
      <Row first href="/yordam" icon="help" title="Yordam" />
      <Row href="/haqida" icon="info" title="Ilova haqida" />
      {token ? <Row icon="logout" danger title="Chiqish" onPress={() => confirm('Hisobdan chiqasizmi?', '', 'Chiqish', () => signOut())} /> : <Row href="/maxfiylik" icon="shield" title="Maxfiylik" />}
    </List>
  )
  return (
    <Screen
      query={token ? q : undefined}
      top={<HRow style={{ minHeight: 44, justifyContent: 'flex-end' }}>{token ? <CBtn white round icon="gear" label="Sozlamalar" href="/profil/sozlamalar" /> : null}</HRow>}
    >
      {!token ? (
        <>
          <Empty icon="user" title="Profilingizga kiring" text="Saqlanganlar, bandlar, xabarlar va o‘z biznesingiz shu yerda bo‘ladi." action={<Btn label="Kirish" href="/kirish?next=/profil" />} />
          {help}
        </>
      ) : !d ? (
        <Gate q={q} />
      ) : (
        <>
          <HRow gap={16}>
            <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: C.tint2, alignItems: 'center', justifyContent: 'center' }}>
              <T s={26} w={800} c={C.link}>
                {(d.me.name || 'X').trim().slice(0, 1).toUpperCase()}
              </T>
            </View>
            <View style={{ flex: 1 }}>
              <H1>{d.me.name || 'Ism kiritilmagan'}</H1>
              <T c={C.muted} mt={4}>
                {phonePretty(d.me.phone) || 'Telefon ulanmagan'}
              </T>
              <HRow gap={4} style={{ marginTop: 4 }}>
                <Icon name="pin" size={14} color={C.muted} />
                <Muted>{areaById(area).label}</Muted>
              </HRow>
            </View>
            <Btn kind="soft" sm icon="pencil" a11y="Tahrirlash" href="/profil/sozlamalar" />
          </HRow>
          <HRow gap={10} style={{ marginTop: 20 }}>
            {([['Saqlangan', d.stats.saved, '/saqlanganlar'], ['Band', d.stats.bookings, '/bandlarim'], ['Kuzatish', d.stats.follows, '/saqlanganlar?tab=bizneslar']] as const).map(([l, n, href]) => (
              <Press key={l} href={href} accessibilityLabel={`${l}: ${n}`} style={{ flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 14 }}>
                <T s={26} w={800}>
                  {n}
                </T>
                <T s={13} w={600} c={C.muted}>
                  {l}
                </T>
              </Press>
            ))}
          </HRow>
          <Promo small style={{ marginTop: 20 }} hasBiz={Boolean(d.counts.bizId)} title={d.counts.bizId ? 'Biznesingizni boshqaring' : 'Mahsulot yoki xizmatingizni soting'} action={d.counts.bizId ? 'Biznes paneli' : 'E’lon berish'} />
          <List style={{ marginTop: 20 }}>
            <Row first href="/xabarlar" icon="chat" title="Xabarlar" end={<BadgeN n={d.counts.msgs} />} />
            <Row href="/saqlanganlar" icon="heart" title="Saqlanganlar" />
            <Row href="/bandlarim" icon="cal" title="Bandlarim" end={d.stats.pending ? <Muted>{d.stats.pending} ta kutilmoqda</Muted> : null} />
            <Row href="/bildirishnomalar" icon="bell" title="Bildirishnomalar" end={<BadgeN n={d.counts.notifs} />} />
            <Row href="/profil/sozlamalar" icon="gear" title="Sozlamalar" />
          </List>
          {help}
        </>
      )}
    </Screen>
  )
}
