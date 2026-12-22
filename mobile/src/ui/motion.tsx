import { useEffect, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewStyle } from 'react-native'

// Telefonda “animatsiyani kamaytirish” yoqilgan bo‘lsa, harakatlar darhol tugaydi.
let calm = false
AccessibilityInfo.isReduceMotionEnabled()
  .then((v) => (calm = v))
  .catch(() => {})
AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => (calm = v))
export const isCalm = () => calm

export const EASE = Easing.bezier(0.22, 1, 0.36, 1)
export const useAnim = (v = 0) => useState(() => new Animated.Value(v))[0]

export function to(v: Animated.Value, toValue: number, duration = 320, delay = 0) {
  return Animated.timing(v, { toValue, duration: calm ? 0 : duration, delay: calm ? 0 : delay, easing: EASE, useNativeDriver: true })
}

/** Birinchi chiqishda mayin ko‘tariladi. `i` — ro‘yxatdagi o‘rni: oldingi oltitasi ketma-ket chiqadi. */
export function Rise({ i = 0, from = 18, style, children }: { i?: number; from?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const y = useAnim()
  useEffect(() => {
    const a = to(y, 1, 380, Math.min(i, 6) * 45)
    a.start()
    return () => a.stop()
  }, [y, i])
  return <Animated.View style={[style, { opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>{children}</Animated.View>
}
