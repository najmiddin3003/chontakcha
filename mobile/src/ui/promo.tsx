import { Image } from 'expo-image'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { C } from '@/lib/theme'
import { Btn, T } from './core'

/** “Cho‘ntakcha Business” taklifi. Narx va to‘lov ilovada yozilmaydi (App Store va Google Play qoidasi). */
export function Promo({ hasBiz, title, action, small, style }: { hasBiz: boolean; title: string; action: string; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const m = small ? 120 : 150
  return (
    <View style={[{ borderRadius: 22, backgroundColor: C.navy, paddingVertical: 22, paddingHorizontal: 20, overflow: 'hidden' }, style]}>
      <Image source={require('@assets/brand/logo_mark_white.png')} style={{ position: 'absolute', right: -26, bottom: -30, width: m, height: m, opacity: 0.95 }} contentFit="contain" />
      <T s={12} w={800} ls={1} upper c={C.g1}>
        Cho‘ntakcha Business
      </T>
      <T s={small ? 19 : 21} w={800} c="#fff" mt={8} style={{ maxWidth: 300 }}>
        {title}
      </T>
      <T s={14} c="rgba(255,255,255,0.78)" mt={8} style={{ maxWidth: 260 }}>
        E’lonlar, narxlar, bandlar va statistika bir joyda.
      </T>
      <Btn label={action} iconEnd="chev" sm={small} href={hasBiz ? '/biznes' : '/biznes/elon/yangi'} style={{ marginTop: 16, alignSelf: 'flex-start' }} />
    </View>
  )
}
