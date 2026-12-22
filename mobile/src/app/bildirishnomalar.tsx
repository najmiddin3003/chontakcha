import { View } from 'react-native'
import { daysBetween, relShort } from '@shared/format'
import { useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Btn, Empty, List, ListTitle, Press, T, Tile, type IconName, type Tone } from '@/ui/core'
import { Gate, LoginNeeded, Screen, TopBack } from '@/ui/screen'

const ICON: Record<string, [IconName, Tone]> = {
  price_drop: ['trend', 'green'], message: ['chat', ''], booking_new: ['cal', ''], booking_ok: ['calcheck', 'green'], booking_no: ['xc', 'red'], booking_cancel: ['xc', 'red'],
  review: ['star', 'amber'], review_reply: ['star', ''], promo: ['megaphone', ''], subscription: ['wallet', 'amber'], new_listing: ['box', ''], welcome: ['sparkles', ''], admin: ['shield', 'amber'],
}

export default function Notifications() {
  const { token } = useStore()
  const q = useApi('notifications', token ? 'notifications' : null)
  const now = new Date()
  const rows = q.data?.rows ?? []
  const age = (d: string) => daysBetween(d, now)
  const groups = [
    ['Bugun', rows.filter((r) => age(r.created_at) <= 0)],
    ['Shu hafta', rows.filter((r) => age(r.created_at) > 0 && age(r.created_at) < 7)],
    ['Oldinroq', rows.filter((r) => age(r.created_at) >= 7)],
  ] as const
  return (
    <Screen top={<TopBack fallback="/profil" />} title="Bildirishnomalar" query={token ? q : undefined}>
      {!token ? (
        <LoginNeeded next="/bildirishnomalar" icon="bell" text="Narx tushganda va bandingiz tasdiqlanganda xabar berishimiz uchun kiring." />
      ) : !q.data ? (
        <Gate q={q} />
      ) : (
        <>
          {!rows.length && <Empty icon="bell" title="Bildirishnoma yo‘q" text="Narx tushsa, band tasdiqlansa yoki yangi xabar kelsa — shu yerda ko‘rasiz." />}
          {groups.map(([label, list]) =>
            list.length ? (
              <View key={label}>
                <ListTitle>{label}</ListTitle>
                <List>
                  {list.map((n, i) => {
                    const [ic, tone] = ICON[n.type] || ['bell', '']
                    return (
                      <Press key={n.id} disabled={!n.link} href={n.link || undefined} style={{ flexDirection: 'row', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2, backgroundColor: n.read ? '#fff' : '#f7f9ff' }}>
                        <Tile icon={ic} tone={tone} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <View style={{ flexDirection: 'row', gap: 10 }}>
                            <T w={800} grow>
                              {n.title}
                            </T>
                            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', height: 22 }}>
                              <T s={12.5} w={600} c={C.muted}>
                                {relShort(n.created_at)}
                              </T>
                              {!n.read && <View accessibilityLabel="Yangi" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.mid }} />}
                            </View>
                          </View>
                          {n.body ? (
                            <T s={14} c={C.ink2} mt={2}>
                              {n.body}
                            </T>
                          ) : null}
                        </View>
                      </Press>
                    )
                  })}
                </List>
              </View>
            ) : null,
          )}
          <Btn kind="outline" block icon="gear" label="Bildirishnoma sozlamalari" href="/profil/sozlamalar" style={{ marginTop: 20 }} />
        </>
      )}
    </Screen>
  )
}
