import { Image } from 'expo-image'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { ScrollView, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AREAS } from '@shared/geo'
import { locateMe } from '@/lib/actions'
import { setPrefs, useStore } from '@/lib/store'
import { C, MAX_W } from '@/lib/theme'
import { Btn, Chip, Eyebrow, Grad, Icon, LinkBtn, T, Tag } from './core'

const TILES = [
  [require('@assets/sample/phone.jpg'), '9,39 mln'],
  [require('@assets/sample/tomato.jpg'), '6 000'],
  [require('@assets/sample/sofa.jpg'), '2,85 mln'],
  [require('@assets/sample/gamepad.jpg'), '12 000'],
  [require('@assets/sample/washer.jpg'), '3,95 mln'],
  [require('@assets/sample/tools.jpg'), '80 000'],
] as const
const FEATS = [
  ['trend', 'Eng arzon taklifni darhol ko‘rasiz'],
  ['nav', 'Do‘kongacha masofa va yo‘l'],
  ['chat', 'Sotuvchi bilan to‘g‘ridan-to‘g‘ri chat'],
] as const

/** Birinchi ochilishdagi tanishtiruv. */
export function Intro({ onDone }: { onDone: () => void }) {
  const ins = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { area } = useStore()
  const [busy, setBusy] = useState(false)
  const t = Math.floor((Math.min(width, 460) - 32 - 20) / 3)
  return (
    <Grad style={{ flex: 1 }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        <View style={{ paddingTop: ins.top + 14, paddingHorizontal: 16, paddingBottom: 22, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <Image source={require('@assets/brand/logo_mark.png')} style={{ width: 30, height: 30 }} contentFit="contain" />
            </View>
            <Image source={require('@assets/brand/logo_word_white.png')} style={{ height: 22, width: 143 }} contentFit="contain" accessibilityLabel="Cho‘ntakcha" />
            <View style={{ flex: 1 }} />
            <Btn label="Kirish" sm kind="glass" href="/kirish" />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16, justifyContent: 'center' }}>
            {TILES.map(([img, price]) => (
              <View key={price} style={{ width: t, height: t, borderRadius: 18, overflow: 'hidden', backgroundColor: '#fff' }}>
                <Image source={img} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                <Tag small tone="white" label={price} style={{ position: 'absolute', left: 6, bottom: 6 }} />
              </View>
            ))}
          </View>
        </View>
        <View style={{ flex: 1, backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
          <View style={{ padding: 16, paddingTop: 26, paddingBottom: 28 + ins.bottom, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}>
            <T s={26} w={800} ls={-0.5} accessibilityRole="header">
              Yaqin atrofdagi narxlarni bir joyda solishtiring
            </T>
            <View style={{ marginTop: 16 }}>
              {FEATS.map(([ic, text]) => (
                <View key={ic} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 8 }}>
                  <Icon name={ic} color={C.mid} />
                  <T w={700} grow>
                    {text}
                  </T>
                </View>
              ))}
            </View>
            <Eyebrow mt={20}>Hududingiz</Eyebrow>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {AREAS.map((a) => (
                <Chip key={a.id} label={a.name} on={a.id === area} icon={a.id === area ? 'check' : undefined} onPress={() => setPrefs({ area: a.id, loc: null })} />
              ))}
            </View>
            <LinkBtn
              icon="locate"
              label="Joylashuvimni aniqlash"
              busy={busy}
              style={{ marginTop: 16, alignSelf: 'flex-start' }}
              onPress={async () => {
                setBusy(true)
                await locateMe()
                setBusy(false)
              }}
            />
            <Btn label="Boshlash" block style={{ marginTop: 24 }} onPress={onDone} />
          </View>
        </View>
      </ScrollView>
    </Grad>
  )
}
