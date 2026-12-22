import { router, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { BizRow, Grid } from '@/ui/cards'
import { Btn, Empty } from '@/ui/core'
import { Tabs } from '@/ui/form'
import { NotifyToggles } from '@/ui/notify'
import { Gate, LoginNeeded, Screen, TopBack } from '@/ui/screen'

export default function Saved() {
  const { token } = useStore()
  const { tab = 'mahsulotlar' } = useLocalSearchParams<{ tab?: string }>()
  const q = useApi('saved', token ? 'saved' : null)
  const items = q.data?.items ?? []
  const bizs = q.data?.businesses ?? []
  const products = items.filter((c) => c.kind === 'product')
  const services = items.filter((c) => c.kind === 'service')
  const active = ['xizmatlar', 'bizneslar'].includes(tab) ? tab : 'mahsulotlar'
  const list = active === 'xizmatlar' ? services : products
  return (
    <Screen top={<TopBack fallback="/profil" />} title="Saqlanganlar" query={token ? q : undefined}>
      {!token ? (
        <LoginNeeded next="/saqlanganlar" icon="heart" text="Yoqqan e’lonlarni saqlash uchun kiring." />
      ) : !q.data ? (
        <Gate q={q} />
      ) : (
        <>
          <Tabs
            items={[
              { value: 'mahsulotlar', label: 'Mahsulotlar', n: products.length },
              { value: 'xizmatlar', label: 'Xizmatlar', n: services.length },
              { value: 'bizneslar', label: 'Bizneslar', n: bizs.length },
            ]}
            value={active}
            onChange={(t) => router.setParams({ tab: t })}
          />
          {active === 'bizneslar' ? (
            bizs.length ? (
              <View style={{ gap: 10 }}>
                {bizs.map((b) => (
                  <BizRow key={b.id} b={b} />
                ))}
              </View>
            ) : (
              <Empty icon="store" title="Kuzatilayotgan biznes yo‘q" text="Biznes sahifasida “Kuzatish”ni bosing — aksiya va yangiliklardan xabardor bo‘lasiz." />
            )
          ) : list.length ? (
            <>
              <View style={{ marginBottom: 16 }}>
                <NotifyToggles only="price" />
              </View>
              <Grid items={list} />
            </>
          ) : (
            <Empty icon="heart" title="Hali hech narsa saqlanmagan" text="Yoqqan e’lonlardagi yurak belgisini bosing — narx tushsa, xabar beramiz." action={<Btn label="E’lonlarni ko‘rish" onPress={() => router.dismissTo('/')} />} />
          )}
        </>
      )}
    </Screen>
  )
}
