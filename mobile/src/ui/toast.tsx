import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { C, NAV_H, shadowLg } from '@/lib/theme'
import { T } from './core'

let show: ((m: string) => void) | null = null
export const toast = (m: string) => show?.(m)

export function Toaster() {
  const [msg, setMsg] = useState<{ t: string; n: number } | null>(null)
  const [y] = useState(() => new Animated.Value(0))
  const { bottom } = useSafeAreaInsets()
  useEffect(() => {
    show = (t) => setMsg((m) => ({ t, n: (m?.n ?? 0) + 1 }))
    return () => {
      show = null
    }
  }, [])
  useEffect(() => {
    if (!msg) return
    AccessibilityInfo.announceForAccessibility(msg.t)
    y.setValue(0)
    Animated.timing(y, { toValue: 1, duration: 180, useNativeDriver: true }).start()
    const t = setTimeout(() => setMsg(null), 3200)
    return () => clearTimeout(t)
  }, [msg, y])
  if (!msg) return null
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: NAV_H + 24 + bottom, alignItems: 'center' }}>
      <Animated.View style={[{ backgroundColor: C.navy, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 14, opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }, shadowLg]}>
        <T s={14} w={700} c="#fff" center>
          {msg.t}
        </T>
      </Animated.View>
    </View>
  )
}
