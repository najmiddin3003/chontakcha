import { Tabs } from 'expo-router'

/** Pastki menyuni har bir ekranning o‘zi chizadi (ui/screen.tsx) — ichki sahifalarda ham saytdagidek turishi uchun. */
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, animation: 'fade' }} tabBar={() => null}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="xarita" />
      <Tabs.Screen name="xabarlar" />
      <Tabs.Screen name="profil" />
    </Tabs>
  )
}
