import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { Block } from '@shared/pages'
import { C } from '@/lib/theme'
import { T } from './core'
import { Screen, TopBack } from './screen'

export const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <Screen top={<TopBack fallback="/profil" />} title={title}>
    {children}
  </Screen>
)
export const P = ({ children, mt = 10 }: { children: ReactNode; mt?: number }) => (
  <T c={C.ink2} lh={24} mt={mt}>
    {children}
  </T>
)
export const Head = ({ children }: { children: ReactNode }) => (
  <T s={18} w={800} accessibilityRole="header" style={{ marginTop: 24, marginBottom: 8 }}>
    {children}
  </T>
)

export function Blocks({ items }: { items: Block[] }) {
  return items.map((b, i) =>
    'h' in b ? (
      <Head key={i}>{b.h}</Head>
    ) : 'p' in b ? (
      <P key={i} mt={i && 'p' in items[i - 1] ? 10 : 0}>
        {b.p}
      </P>
    ) : (
      <View key={i} style={{ marginVertical: 8, gap: 4 }}>
        {b.ul.map((x) => (
          <View key={x} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: C.ink2, marginTop: 10, marginLeft: 4 }} />
            <T c={C.ink2} lh={24} grow>
              {x}
            </T>
          </View>
        ))}
      </View>
    ),
  )
}
