import { router, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { View } from 'react-native'
import { money } from '@shared/format'
import { areaById } from '@shared/geo'
import { replace, share } from '@/lib/actions'
import { useApi } from '@/lib/api'
import { askPush } from '@/lib/push'
import { C } from '@/lib/theme'
import { Btn, Card, H1, HRow, Icon, Note, Pic, Price, T, Tag } from '@/ui/core'
import { Gate, Screen } from '@/ui/screen'

export default function Done() {
  const { id, yangi } = useLocalSearchParams<{ id: string; yangi?: string }>()
  const q = useApi('listing', `listings/${id}`)
  const d = q.data
  useEffect(() => {
    askPush()
  }, [])
  return (
    <Screen nav={null} top={<View style={{ height: 44 }} />}>
      <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: C.greenTint, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: 12 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" size={32} color="#fff" />
        </View>
      </View>
      <H1 center mt={16}>
        E’loningiz chiqdi!
      </H1>
      {!d ? (
        <Gate q={q} />
      ) : (
        <>
          <T c={C.muted} center mt={8}>
            Endi u qidiruvda va xaritada ko‘rinadi. {areaById(d.business.area).name} bo‘yicha xaridorlar uni topa oladi.
          </T>
          <Card href={`/e/${d.listing.id}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 20 }}>
            {d.listing.photos[0] ? <Pic uri={d.listing.photos[0]} style={{ width: 64, height: 64, borderRadius: 12 }} /> : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <T w={700} numberOfLines={1}>
                {d.listing.title}
              </T>
              <Price value={d.listing.price} unit={d.listing.unit} s={17} small={14} />
            </View>
            <Tag tone={d.listing.available ? 'green' : ''} dot={d.listing.available} label={d.listing.available ? 'Mavjud' : 'Tugagan'} />
          </Card>
          {yangi === '1' && (
            <Note tone="tint" icon="store" style={{ marginTop: 12 }}>
              Biznes sahifangiz ham ochildi. Yangi band va xabarlar haqida bildirishnoma beramiz.
            </Note>
          )}
          <HRow gap={10} style={{ marginTop: 16 }}>
            <Btn kind="soft" grow icon="share" label="Ulashish" onPress={() => share(d.listing.title, `${d.listing.title} — ${money(d.listing.price)} ${d.listing.unit}`, d.url, { listingId: d.listing.id, businessId: d.business.id })} />
            <Btn kind="outline" grow icon="plus" label="Yana qo‘shish" onPress={() => replace('/biznes/elon/yangi')} />
          </HRow>
        </>
      )}
      <Btn block label="Boshqaruv paneliga o‘tish" style={{ marginTop: 16 }} onPress={() => (router.canDismiss() && router.dismissAll(), router.push('/biznes'))} />
    </Screen>
  )
}
