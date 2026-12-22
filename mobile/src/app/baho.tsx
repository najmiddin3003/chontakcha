import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { REVIEW_TAGS } from '@shared/categories'
import { back } from '@/lib/actions'
import { post, useApi, type Api } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Btn, Card, Chip, H3, Muted, Note, Press, Star, T } from '@/ui/core'
import { Input, Label, Select } from '@/ui/form'
import { AddTile, Photo, usePhotoPicker } from '@/ui/photos'
import { Gate, LoginNeeded, Screen, TopBack } from '@/ui/screen'
import { toast } from '@/ui/toast'

const WORDS = ['', 'Yomon', 'Qoniqarsiz', 'O‘rtacha', 'Yaxshi', 'A’lo']

export default function ReviewScreen() {
  const p = useLocalSearchParams<{ l?: string; b?: string; bk?: string }>()
  const { token } = useStore()
  const qs = new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]).toString()
  const q = useApi('reviewTarget', token ? 'review-target?' + qs : null)
  const fallback = p.l ? `/e/${p.l}` : `/b/${p.b}`
  if (q.data && !q.data.blocked) return <Form d={q.data} bookingId={p.bk} fallback={fallback} />
  return (
    <Screen nav={null} top={<TopBack fallback={fallback} close />} title="Baho qoldirish" sub={q.data?.name}>
      {!token ? <LoginNeeded next={'/baho?' + qs} icon="star" text="Baho qoldirish uchun Telegram orqali kiring." /> : q.data ? <Note tone="amber">{q.data.blocked === 'own' ? 'O‘z biznesingizga baho qo‘ya olmaysiz.' : 'Namuna biznesga baho qo‘yib bo‘lmaydi.'}</Note> : <Gate q={q} />}
    </Screen>
  )
}

function Form({ d, bookingId, fallback }: { d: Api['reviewTarget']; bookingId?: string; fallback: string }) {
  const [lid, setLid] = useState(d.initialListing)
  const [rating, setRating] = useState(d.existing?.rating || 0)
  const [tags, setTags] = useState<string[]>(d.existing?.tags || [])
  const [body, setBody] = useState(d.existing?.body || '')
  const [photo, setPhoto] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const pic = usePhotoPicker({ kind: 'r', max: 1024, onUrl: setPhoto })
  const submit = async () => {
    setBusy(true)
    const r = await post('reviews/create', { listingId: lid, bookingId: bookingId || null, rating, tags, body, photo })
    setBusy(false)
    toast(r.ok ? 'Rahmat! Bahoyingiz qabul qilindi' : r.error)
    if (r.ok) back(fallback)
  }
  return (
    <Screen nav={null} top={<TopBack fallback={fallback} close />} title="Baho qoldirish" sub={d.name} bar={<Btn label="Yuborish" grow busy={busy} disabled={!rating || pic.busy > 0} onPress={submit} />}>
      {d.listings.length > 1 && (
        <View style={{ marginBottom: 16 }}>
          <Label first>Nima uchun baho?</Label>
          <Select title="Nima uchun baho?" value={lid} options={d.listings.map((l) => ({ value: l.id, label: l.title }))} onChange={setLid} />
        </View>
      )}
      <Card style={{ alignItems: 'center' }}>
        <H3>Tajribangiz qanday bo‘ldi?</H3>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Press key={i} onPress={() => setRating(i)} accessibilityLabel={`${i} yulduz`} accessibilityState={{ selected: i <= rating }} style={{ padding: 2 }}>
              <Star on={i <= rating} size={40} />
            </Press>
          ))}
        </View>
        <T w={700} c={C.link} mt={8} style={{ minHeight: 22 }}>
          {WORDS[rating]}
        </T>
      </Card>
      <H3 mt={20}>Nima yoqdi?</H3>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        {REVIEW_TAGS.map((t) => {
          const on = tags.includes(t)
          return <Chip key={t} label={t} on={on} icon={on ? 'check' : undefined} onPress={() => setTags((x) => (on ? x.filter((y) => y !== t) : [...x, t]))} />
        })}
      </View>
      <Label opt="ixtiyoriy">Izoh</Label>
      <Input area value={body} onChangeText={setBody} maxLength={1000} placeholder="Nima yoqdi yoki yoqmadi?" />
      <Muted s={12} mt={6} style={{ textAlign: 'right' }}>
        {body.length}/1000
      </Muted>
      <H3 mt={12} style={{ marginBottom: 10 }}>
        Rasm
      </H3>
      {photo ? <Photo uri={photo} size={84} onRemove={() => setPhoto(null)} /> : <AddTile size={84} label="Rasm" busy={pic.busy > 0} onPress={pic.pick} />}
      {pic.sheet}
      <Muted mt={12}>Izohingiz “{d.userName}” nomi bilan chiqadi. Sotuvchi unga javob yozishi mumkin.</Muted>
    </Screen>
  )
}
