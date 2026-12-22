import { Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, useFonts } from '@expo-google-fonts/manrope'
import { Stack, type ErrorBoundaryProps } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { usePush } from '@/lib/push'
import { loadStore, useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Btn, Empty } from '@/ui/core'
import { Toaster } from '@/ui/toast'
import { UpdateBar } from '@/ui/update-bar'

export const unstable_settings = { initialRouteName: '(tabs)' }

SplashScreen.preventAutoHideAsync().catch(() => {})
SystemUI.setBackgroundColorAsync(C.bg).catch(() => {})
loadStore()

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: C.bg }}>
      <Empty icon="alert" title="Nimadir xato ketdi" text="Qayta urinib ko‘ring. Takrorlansa, ilovani yopib oching." action={<Btn label="Qayta urinish" onPress={retry} />} />
    </View>
  )
}

export default function Root() {
  const { ready } = useStore()
  const [fonts, fontError] = useFonts({ Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold })
  const ok = ready && (fonts || Boolean(fontError))
  useEffect(() => {
    if (ok) SplashScreen.hideAsync().catch(() => {})
  }, [ok])
  if (!ok) return null
  return (
    <SafeAreaProvider>
      <Shell />
    </SafeAreaProvider>
  )
}

function Shell() {
  usePush()
  return (
    <View style={{ flex: 1, backgroundColor: C.mid }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.mid } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="kirish" options={{ presentation: 'modal' }} />
        {/* Sotuvchi bo‘limlari pastki menyudan almashadi — siljishsiz. */}
        {['biznes/index', 'biznes/elonlar', 'biznes/bandlar', 'biznes/xabarlar'].map((n) => (
          <Stack.Screen key={n} name={n} options={{ animation: 'fade', animationDuration: 120 }} />
        ))}
      </Stack>
      <UpdateBar />
      <Toaster />
    </View>
  )
}
