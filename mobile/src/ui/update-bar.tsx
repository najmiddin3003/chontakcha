import * as Updates from 'expo-updates'
import { useEffect, useRef, useState } from 'react'
import { AppState, Animated, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useStore } from '@/lib/store'
import { C, NAV_H, shadowLg } from '@/lib/theme'
import { Btn, T } from './core'
import { to, useAnim } from './motion'

const EVERY = 10 * 60_000

/**
 * Yangi versiya fonda o‘zi yuklanadi va ilova keyingi safar ochilganda ishga tushadi.
 * Ilova ochiq turgan bo‘lsa, shu tasma chiqadi: foydalanuvchi yozayotgan e’loni yoki xabari yo‘qolmasin deb o‘zimiz qayta yoqmaymiz.
 */
export function UpdateBar() {
  const { isUpdatePending } = Updates.useUpdates()
  const [hidden, setHidden] = useState(false)
  const [busy, setBusy] = useState(false)
  const y = useAnim()
  const last = useRef(0)
  const { bottom } = useSafeAreaInsets()
  const { seenIntro } = useStore()

  useEffect(() => {
    if (!Updates.isEnabled) return
    last.current = Date.now() // ochilishda kutubxonaning o‘zi tekshiradi
    const sub = AppState.addEventListener('change', async (s) => {
      if (s !== 'active' || Date.now() - last.current < EVERY) return
      last.current = Date.now()
      try {
        if ((await Updates.checkForUpdateAsync()).isAvailable) await Updates.fetchUpdateAsync()
      } catch {} // internet yo‘q — keyingi safar
    })
    return () => sub.remove()
  }, [])

  const show = isUpdatePending && seenIntro && !hidden // tanishtiruvda “Boshlash” tugmasini to‘smasin
  useEffect(() => {
    if (show) to(y, 1, 420).start()
  }, [show, y])
  if (!show) return null
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: 12, right: 12, bottom: NAV_H + 16 + bottom, backgroundColor: C.navy, borderRadius: 18, padding: 12, paddingLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
        { opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] },
        shadowLg,
      ]}
    >
      <View style={{ flex: 1 }}>
        <T s={14.5} w={800} c="#fff">
          Yangi versiya tayyor
        </T>
        <T s={12.5} c="rgba(255,255,255,0.75)">
          Bir soniyada yangilanadi
        </T>
      </View>
      <Btn sm kind="outline" label="Keyin" onPress={() => setHidden(true)} />
      <Btn
        sm
        label="Yangilash"
        busy={busy}
        onPress={() => {
          setBusy(true)
          Updates.reloadAsync().catch(() => setBusy(false))
        }}
      />
    </Animated.View>
  )
}
