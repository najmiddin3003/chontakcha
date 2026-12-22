import { router, usePathname } from 'expo-router'
import { SITE } from '@/lib/api'
import { open } from '@/lib/actions'
import { Btn, Empty } from '@/ui/core'
import { Screen, TopBack } from '@/ui/screen'

/** Ilovada yo‘q sahifa (masalan, /admin yoki eski havola): saytda ochish taklif qilinadi. */
export default function NotFound() {
  const path = usePathname()
  return (
    <Screen nav={null} top={<TopBack />}>
      <Empty icon="searchx" title="Bu sahifa ilovada yo‘q" text="Uni saytda ochishingiz mumkin." action={<Btn label="Saytda ochish" onPress={() => open(SITE + path)} />} />
      <Btn kind="ghost" block label="Bosh sahifa" onPress={() => router.dismissTo('/')} />
    </Screen>
  )
}
