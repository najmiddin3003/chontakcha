import { useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { Card, Checklist, Note, T } from '@/ui/core'
import { Gate, Screen, TopBack } from '@/ui/screen'
import { NoBiz, subText, useSellerGate } from '@/ui/seller'

/** Faqat holat. Narx, to‘lov va tashqi to‘lovga havola ilovada bo‘lmaydi (App Store 3.1.1, Google Play to‘lov qoidasi). */
export default function Subscription() {
  const { token } = useStore()
  const gate = useSellerGate('/biznes/obuna')
  const q = useApi('panel', token ? 'seller/panel' : null)
  const s = q.data ? subText(q.data.sub) : null
  return (
    <Screen nav={gate || !q.data ? 'buyer' : 'seller'} top={<TopBack fallback="/biznes" />} title="Obuna holati" query={token ? q : undefined}>
      {gate ??
        (q.data === null ? (
          <NoBiz />
        ) : !s ? (
          <Gate q={q} />
        ) : (
          <>
            <Note tone={s.tone || 'tint'} icon={s.tone === 'red' ? 'eyeoff' : 'clock'}>
              <T s={14}>
                <T s={14} w={700}>
                  {s.title}
                  {s.text ? '. ' : ''}
                </T>
                {s.text}
              </T>
            </Note>
            <Card style={{ marginTop: 16 }}>
              <T w={700}>Cho‘ntakcha Business</T>
              <Checklist items={['Cheksiz e’lon joylash', 'Biznes profili va xaritada belgi', 'Chat, baho va izohlar', 'Ko‘rish, qo‘ng‘iroq va yo‘nalish statistikasi', 'Kuzatuvchilarga aksiya yuborish']} />
            </Card>
          </>
        ))}
    </Screen>
  )
}
