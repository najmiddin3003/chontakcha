import { Image } from 'expo-image'
import { useState } from 'react'
import { ScrollView, useWindowDimensions, View } from 'react-native'
import { CATEGORIES } from '@shared/categories'
import { AREAS, areaById } from '@shared/geo'
import { go, locateMe } from '@/lib/actions'
import { useApi } from '@/lib/api'
import { setPrefs, useStore } from '@/lib/store'
import { C, MAX_W, shadow } from '@/lib/theme'
import { BizRow, Grid, HScroll } from '@/ui/cards'
import { BadgeN, Btn, Empty, Icon, Muted, Pic, Press, SecHead, T, Tag } from '@/ui/core'
import { Hint, Options, Sheet } from '@/ui/form'
import { Intro } from '@/ui/intro'
import { Promo } from '@/ui/promo'
import { CBtn, Gate, Screen } from '@/ui/screen'
import { toast } from '@/ui/toast'

export default function Home() {
  const { seenIntro } = useStore()
  return seenIntro ? <HomeView /> : <Intro onDone={() => setPrefs({ seenIntro: true })} />
}

function HomeView() {
  const q = useApi('home', 'home')
  const { width } = useWindowDimensions()
  const cat = Math.floor((Math.min(width, MAX_W) - 32 - 30) / 4)
  const d = q.data
  return (
    <Screen top={<Top notifs={d?.counts?.notifs ?? 0} />} query={q}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 14 }}>
        {CATEGORIES.filter((c) => c.img).map((c) => (
          <Press key={c.id} href={`/qidiruv?k=${c.id}`} accessibilityLabel={c.name} style={{ width: cat, alignItems: 'center', gap: 8 }}>
            <View style={{ width: cat, height: cat, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: '#fff' }}>
              <Pic uri={c.img} style={{ width: '100%', height: '100%', backgroundColor: '#fff' }} />
            </View>
            <T s={13} w={700} center numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {c.short || c.name}
            </T>
          </Press>
        ))}
      </View>

      {!d ? (
        <Gate q={q} />
      ) : (
        <>
          {d.cheap.length > 0 && (
            <View style={{ marginTop: 28 }}>
              <SecHead title="Eng arzon narxlar" sub="Bir xil mahsulot yaqin do‘konlar bo‘yicha solishtirildi" href="/qidiruv?saralash=arzon" />
              <HScroll items={d.cheap} group />
            </View>
          )}
          <Promo style={{ marginTop: 28 }} hasBiz={Boolean(d.counts?.bizId)} title="Do‘koningizni yaqin atrofdagi xaridorlarga ko‘rsating" action={d.counts?.bizId ? 'Biznes paneli' : 'Biznes ochish'} />
          <View style={{ marginTop: 28 }}>
            <SecHead title="Yaqiningizdagi takliflar" href="/qidiruv?saralash=yaqin" />
            {d.near.length ? <Grid items={d.near} /> : <Empty icon="box" title="Hozircha e’lonlar yo‘q" text="Birinchi bo‘lib e’lon joylang — xaridorlar sizni topadi." action={<Btn label="E’lon berish" href="/biznes/elon/yangi" />} />}
          </View>
          {d.businesses.length > 0 && (
            <View style={{ marginTop: 28 }}>
              <SecHead title="Yaqin atrofdagi bizneslar" href="/qidiruv?tur=biznes" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
                {d.businesses.map((b) => (
                  <BizRow key={b.id} b={b} style={{ width: 300 }} />
                ))}
              </ScrollView>
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', marginTop: 28 }}>
            <Tag small label="Beta" />
            <Muted s={12.5} style={{ flexShrink: 1 }}>
              “Namuna” belgili e’lonlar ko‘rsatish uchun qo‘yilgan.
            </Muted>
          </View>
        </>
      )}
    </Screen>
  )
}

function Top({ notifs }: { notifs: number }) {
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={[{ width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }, shadow]}>
          <Image source={require('@assets/brand/logo_mark.png')} style={{ width: 30, height: 30 }} contentFit="contain" />
        </View>
        <AreaPicker />
        <CBtn white icon="bell" label="Bildirishnomalar" href="/bildirishnomalar">
          <BadgeN n={notifs} style={{ position: 'absolute', top: -5, right: -5, borderWidth: 2, borderColor: '#fff' }} />
        </CBtn>
      </View>
      <Press onPress={() => go('/qidiruv?fokus=1')} accessibilityLabel="Qidiruv" style={{ marginTop: 14, height: 54, borderRadius: 16, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, boxShadow: '0 4px 18px rgba(14,20,51,0.14)' }}>
        <Icon name="search" size={22} color={C.mid} />
        <T s={16} c={C.ph}>
          Nima qidiryapsiz?
        </T>
      </Press>
    </>
  )
}

function AreaPicker() {
  const { area, loc } = useStore()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  return (
    <>
      <Press onPress={() => setOpen(true)} accessibilityLabel="Hududni tanlash" style={[{ flex: 1, height: 44, borderRadius: 14, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10 }, shadow]}>
        <Icon name="pin" color={C.mid} />
        <T w={700} numberOfLines={1} grow>
          {loc ? `${areaById(area).name} · yaqinim` : areaById(area).label}
        </T>
        <Icon name="chevd" size={18} />
      </Press>
      <Sheet open={open} title="Hududni tanlang" onClose={() => setOpen(false)}>
        <Options
          items={AREAS.map((a) => ({ value: a.id, label: a.label, icon: 'pin' as const }))}
          value={area}
          onPick={(id) => {
            setPrefs({ area: id, loc: null })
            setOpen(false)
          }}
        />
        <Btn
          kind="soft"
          block
          icon="locate"
          label="Joylashuvimni aniqlash"
          busy={busy}
          style={{ marginTop: 12 }}
          onPress={async () => {
            setBusy(true)
            const ok = await locateMe()
            setBusy(false)
            if (ok) {
              setOpen(false)
              toast('Masofalar joylashuvingizdan hisoblanadi')
            }
          }}
        />
        <Hint center>Masofalar tanlangan hudud markazidan yoki joylashuvingizdan hisoblanadi.</Hint>
      </Sheet>
    </>
  )
}
