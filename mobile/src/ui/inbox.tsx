import { useState } from 'react'
import { View } from 'react-native'
import { useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { ConvList } from './chats'
import { Chip } from './core'
import { Seg } from './form'
import { Gate, LoginNeeded, Screen, TopBack } from './screen'

/** Xabarlar ro‘yxati: xaridor (pastki menyu “Xabarlar”) va sotuvchi (biznes paneli) uchun bitta ekran. */
export function Inbox({ seller }: { seller?: boolean }) {
  const { token } = useStore()
  const [rol, setRol] = useState<'' | 'xaridor' | 'sotuvchi'>(seller ? 'sotuvchi' : '')
  const [f, setF] = useState<'all' | 'new'>('all')
  const q = useApi('chats', token ? 'chats' + (rol ? `?rol=${rol}` : '') : null)
  const all = q.data?.rows ?? []
  const unread = all.filter((r) => r.unread > 0)
  return (
    <Screen nav={seller ? 'seller' : 'buyer'} top={<TopBack fallback={seller ? '/biznes' : '/'} />} title="Xabarlar" query={token ? q : undefined}>
      {!token ? (
        <LoginNeeded next={seller ? '/biznes/xabarlar' : '/xabarlar'} icon="chat" text="Sotuvchilar bilan yozishish uchun Telegram orqali kiring." />
      ) : (
        <>
          {q.data?.hasBiz && !seller && (
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {([['', 'Hammasi'], ['xaridor', 'Men yozganlar'], ['sotuvchi', 'Biznesimga']] as const).map(([v, l]) => (
                <Chip key={v} sm label={l} on={rol === v} onPress={() => setRol(v)} />
              ))}
            </View>
          )}
          <View style={{ marginBottom: 16 }}>
            <Seg items={[{ value: 'all', label: 'Hammasi' }, { value: 'new', label: `O‘qilmagan${unread.length ? ` · ${unread.length}` : ''}` }]} value={f} onChange={setF} />
          </View>
          {q.data ? <ConvList seller={seller} rows={f === 'new' ? unread : all} /> : <Gate q={q} />}
        </>
      )}
    </Screen>
  )
}
