import Constants from 'expo-constants'
import { useState } from 'react'
import { View } from 'react-native'
import { phonePretty } from '@shared/format'
import { AREAS } from '@shared/geo'
import { confirm, signOut } from '@/lib/actions'
import { post, useApi, type Api } from '@/lib/api'
import { setPrefs, useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { Btn, Card, Icon, List, ListTitle, Muted, Note, Press, Row, T } from '@/ui/core'
import { Err, Hint, Input, Label, Select } from '@/ui/form'
import { NotifyToggles } from '@/ui/notify'
import { Gate, LoginNeeded, Screen, TopBack } from '@/ui/screen'
import { toast } from '@/ui/toast'

export default function Settings() {
  const { token } = useStore()
  const q = useApi('me', token ? 'me' : null)
  return (
    <Screen top={<TopBack fallback="/profil" />} title="Sozlamalar">
      {!token ? (
        <LoginNeeded next="/profil/sozlamalar" icon="gear" text="Sozlamalarni o‘zgartirish uchun kiring." />
      ) : !q.data ? (
        <Gate q={q} />
      ) : (
        <>
          <ListTitle>Profil</ListTitle>
          <ProfileForm me={q.data.me} />
          <ListTitle>Bildirishnomalar</ListTitle>
          <NotifyToggles />
          <ListTitle>Boshqa</ListTitle>
          <List>
            <Row first href="/maxfiylik" icon="shield" title="Maxfiylik" />
            <Row href="/shartlar" icon="info" title="Foydalanish shartlari" />
            <Row href="/yordam" icon="help" title="Yordam" />
            <Row href="/haqida" icon="info" title="Ilova haqida" end={<Muted>{Constants.expoConfig?.version}-versiya</Muted>} />
          </List>
          <Btn kind="outline" block icon="logout" label="Chiqish" style={{ marginTop: 16 }} onPress={() => confirm('Hisobdan chiqasizmi?', '', 'Chiqish', () => signOut())} />
          <Delete />
        </>
      )}
    </Screen>
  )
}

function ProfileForm({ me }: { me: Api['me']['me'] }) {
  const [name, setName] = useState(me.name)
  const [area, setArea] = useState(me.area)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  return (
    <Card>
      <Label first>Ism</Label>
      <Input value={name} onChangeText={setName} maxLength={60} autoComplete="name" />
      <Label>Telefon</Label>
      <Input value={phonePretty(me.phone) || 'Ulanmagan'} editable={false} />
      <Hint>{me.phone ? 'Raqam Telegram orqali tasdiqlangan. O‘zgartirish uchun yangi raqam bilan qayta kiring.' : 'Telegram orqali kirsangiz, raqam ulanadi.'}</Hint>
      <Label>Hudud</Label>
      <Select title="Hudud" value={area} options={AREAS.map((a) => ({ value: a.id, label: a.label }))} onChange={setArea} />
      <Err>{error}</Err>
      <Btn
        block
        label="Saqlash"
        busy={busy}
        disabled={!name.trim()}
        style={{ marginTop: 16 }}
        onPress={async () => {
          setBusy(true)
          const r = await post('me/update', { name, area })
          setBusy(false)
          setError(r.ok ? undefined : r.error)
          if (r.ok) {
            if (area !== me.area) setPrefs({ area, loc: null })
            toast('Saqlandi')
          }
        }}
      />
    </Card>
  )
}

function Delete() {
  const [open, setOpen] = useState(false)
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false)
  const ok = word.trim().toLowerCase().replace(/['ʻʼ’`]/g, '‘') === 'o‘chirish'
  return (
    <Card style={{ marginTop: 16 }}>
      <Press onPress={() => setOpen(!open)} accessibilityState={{ expanded: open }} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T w={700} c={C.redText} grow>
          Akkauntni o‘chirish
        </T>
        <Icon name="chevd" size={18} color={C.redText} />
      </Press>
      {open && (
        <View>
          <Note tone="red" icon="warn" style={{ marginTop: 12 }}>
            Profil, saqlanganlar, xabarlar va bandlaringiz o‘chiriladi. Biznesingiz bo‘lsa, e’lonlari yashiriladi. Bu amalni qaytarib bo‘lmaydi.
          </Note>
          <Label>Tasdiqlash uchun “o‘chirish” deb yozing</Label>
          <Input value={word} onChangeText={setWord} autoCapitalize="none" autoCorrect={false} />
          <Btn
            kind="danger"
            block
            label="Akkauntni o‘chirish"
            disabled={!ok}
            busy={busy}
            style={{ marginTop: 10 }}
            onPress={() =>
              confirm('Akkaunt butunlay o‘chirilsinmi?', 'Bu amalni qaytarib bo‘lmaydi.', 'O‘chirish', async () => {
                setBusy(true)
                const r = await post('me/delete')
                setBusy(false)
                if (!r.ok) return toast(r.error)
                await signOut(false)
                toast('Akkauntingiz o‘chirildi')
              })
            }
          />
        </View>
      )}
    </Card>
  )
}
