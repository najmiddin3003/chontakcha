import { useState } from 'react'
import { View } from 'react-native'
import { ago, shortName } from '@shared/format'
import type { Json, SellerReview } from '@shared/types'
import { post, useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { RatingSummary, Reply } from '@/ui/cards'
import { Avatar, Btn, Card, Chip, Empty, HRow, Muted, Stars, T } from '@/ui/core'
import { Input } from '@/ui/form'
import { Gate, Screen, TopBack } from '@/ui/screen'
import { useSellerGate } from '@/ui/seller'
import { toast } from '@/ui/toast'

export default function SellerReviews() {
  const { token } = useStore()
  const gate = useSellerGate('/biznes/izohlar')
  const q = useApi('sellerReviews', token ? 'seller/reviews' : null)
  const [f, setF] = useState<'' | 'javobsiz' | 'hammasi' | 'past'>('')
  const all = q.data?.rows ?? []
  const open = all.filter((r) => !r.reply)
  const filter = f || (open.length ? 'javobsiz' : 'hammasi')
  const list = filter === 'javobsiz' ? open : filter === 'past' ? all.filter((r) => r.rating <= 3) : all
  return (
    <Screen nav="seller" top={<TopBack fallback="/biznes" />} title="Izohlar va javoblar" query={token ? q : undefined}>
      {gate ??
        (!q.data ? (
          <Gate q={q} />
        ) : (
          <>
            {all.length > 0 && <RatingSummary percent ratings={all.map((r) => r.rating)} />}
            <HRow style={{ marginVertical: 16 }}>
              <Chip sm label={`Javobsiz ${open.length}`} on={filter === 'javobsiz'} onPress={() => setF('javobsiz')} />
              <Chip sm label={`Hammasi ${all.length}`} on={filter === 'hammasi'} onPress={() => setF('hammasi')} />
              <Chip sm label="Past baho" on={filter === 'past'} onPress={() => setF('past')} />
            </HRow>
            {list.length ? list.map((r) => <Item key={r.id} r={r} reload={q.reload} />) : <Empty icon="star" title={all.length ? 'Bu yerda izoh yo‘q' : 'Hali izoh yo‘q'} text="Xaridorlar baho qoldirsa, shu yerda ko‘rasiz va javob yozasiz." />}
            <Muted center mt={16}>
              Har izohga bitta ochiq javob yoziladi. Javob hammaga ko‘rinadi.
            </Muted>
          </>
        ))}
    </Screen>
  )
}

function Item({ r, reload }: { r: Json<SellerReview>; reload: () => Promise<void> }) {
  const [open, setOpen] = useState(!r.reply)
  const [text, setText] = useState(r.reply || '')
  const [busy, setBusy] = useState(false)
  return (
    <Card style={{ marginBottom: 10 }}>
      <HRow gap={12}>
        <Avatar person size="sm" name={r.name} />
        <View style={{ flex: 1 }}>
          <T w={700}>{shortName(r.name)}</T>
          <HRow gap={6}>
            <Stars n={r.rating} size={13} />
            <Muted>{ago(r.created_at)}</Muted>
          </HRow>
        </View>
      </HRow>
      {r.title ? (
        <T s={13} w={700} c={C.muted} mt={8}>
          {r.title}
        </T>
      ) : null}
      {r.body ? (
        <T s={14.5} c={C.ink2} mt={10}>
          {r.body}
        </T>
      ) : null}
      {r.reply && !open ? <Reply title="Sizning javobingiz" text={r.reply} /> : null}
      {open ? (
        <View style={{ marginTop: 12 }}>
          <Input area minH={80} value={text} onChangeText={setText} maxLength={600} placeholder="Ochiq javob yozing…" />
          <HRow style={{ marginTop: 8, justifyContent: 'flex-end' }}>
            {r.reply ? <Btn kind="ghost" sm label="Bekor" onPress={() => (setOpen(false), setText(r.reply || ''))} /> : null}
            <Btn
              sm
              icon="send"
              label="Javob berish"
              busy={busy}
              disabled={text.trim().length < 2}
              onPress={async () => {
                setBusy(true)
                const x = await post(`seller/reviews/${r.id}/reply`, { text })
                setBusy(false)
                toast(x.ok ? 'Javob saqlandi' : x.error)
                if (x.ok) {
                  setOpen(false)
                  reload()
                }
              }}
            />
          </HRow>
        </View>
      ) : (
        <Btn kind="soft" sm icon="pencil" label="Javobni tahrirlash" style={{ marginTop: 12, alignSelf: 'flex-start' }} onPress={() => setOpen(true)} />
      )}
    </Card>
  )
}
