import { useState } from 'react'
import { View } from 'react-native'
import { post, useApi } from '@/lib/api'
import { askPush } from '@/lib/push'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { List, Muted } from './core'
import { SwitchRow } from './form'
import { toast } from './toast'

const KEYS = [
  ['price', 'Narx tushsa', 'Saqlangan mahsulotlar'],
  ['messages', 'Yangi xabarlar', 'Sotuvchilar va xaridorlar javobi'],
  ['bookings', 'Band holati', 'Tasdiqlash va eslatma'],
  ['follows', 'Kuzatilgan bizneslar', 'Aksiya va yangiliklar'],
] as const

export function NotifyToggles({ only }: { only?: (typeof KEYS)[number][0] }) {
  const { token } = useStore()
  const me = useApi('me', token ? 'me' : null).data?.me
  const [own, setOwn] = useState<Record<string, boolean>>({})
  return (
    <List>
      {KEYS.filter(([k]) => !only || only === k).map(([k, t, s], i) => (
        <View key={k} style={{ paddingHorizontal: 16, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2 }}>
          <SwitchRow
            label={t}
            sub={s}
            on={own[k] ?? me?.notify[k] !== false}
            onChange={async (on) => {
              setOwn((x) => ({ ...x, [k]: on }))
              const r = await post('me/notify', { key: k, on })
              if (!r.ok) {
                setOwn((x) => ({ ...x, [k]: !on }))
                toast('Saqlanmadi')
              } else if (on) askPush()
            }}
          />
        </View>
      ))}
      {!only && me && (
        <View style={{ paddingHorizontal: 16, paddingVertical: 11, borderTopWidth: 1, borderTopColor: C.line2 }}>
          <Muted>{me.hasTelegram ? 'Bildirishnomalar ilovada va Telegram botda keladi.' : 'Telegram orqali kirsangiz, bildirishnomalar botga ham keladi.'}</Muted>
        </View>
      )}
    </List>
  )
}
