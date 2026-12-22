import * as AppleAuthentication from 'expo-apple-authentication'
import * as Device from 'expo-device'
import { router, useLocalSearchParams, type Href } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { AppState, View } from 'react-native'
import { open, signIn } from '@/lib/actions'
import { post, useApi } from '@/lib/api'
import { askPush } from '@/lib/push'
import { setPrefs } from '@/lib/store'
import { C, isIOS } from '@/lib/theme'
import { Btn, Card, H1, HRow, LinkBtn, Muted, Note, Press, Spin, T, Tile } from '@/ui/core'
import { Err, Input } from '@/ui/form'
import { Screen, TopBack } from '@/ui/screen'

const device = () => [Device.modelName, Device.osName, Device.osVersion].filter(Boolean).join(' · ').slice(0, 80)
const safe = (n?: string) => (n && /^\/(?![/\\])/.test(n) && !n.startsWith('/kirish') ? n : '')

export default function Login() {
  const { next } = useLocalSearchParams<{ next?: string }>()
  const cfg = useApi('config', 'config').data
  const [error, setError] = useState<string | null>(null)

  const finish = useCallback(
    async (t: string) => {
      await signIn(t)
      setPrefs({ seenIntro: true })
      const to = safe(next)
      // Kirish oynasi yopiladi; mehmon ko‘rgan sahifa kerakli joy bo‘lsa, ustiga yana ochilmaydi.
      if (router.canGoBack()) router.back()
      else router.replace('/')
      if (to && to !== '/') setTimeout(() => router.navigate(to as Href), 350)
      askPush()
    },
    [next],
  )
  return (
    <Screen nav={null} top={<TopBack close />}>
      <Tile icon="phonedev" size={56} r={16} />
      <H1 mt={16}>Cho‘ntakcha’ga kirish</H1>
      <T c={C.muted} mt={4}>
        Telefon raqamingiz Telegram orqali tasdiqlanadi. Parol va SMS kod kerak emas.
      </T>
      <View style={{ backgroundColor: '#fff', borderRadius: 22, borderWidth: 1, borderColor: C.line, paddingVertical: 22, paddingHorizontal: 18, marginTop: 20 }}>
        <Telegram onToken={finish} />
        {isIOS && cfg?.apple && <Apple onToken={finish} onError={setError} />}
        <Err>{error}</Err>
        <View style={{ gap: 12, marginTop: 18 }}>
          {['“Telegram orqali kirish” tugmasini bosing — Telegram ochiladi.', 'Botda “Start”, keyin “Raqamni yuborish” yoki “Ha, bu men”ni bosing.', 'Ilovaga qayting — avtomatik kirasiz.'].map((s, i) => (
            <View key={s} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}>
                <T s={13} w={700} c={C.link}>
                  {i + 1}
                </T>
              </View>
              <T s={14.5} w={600} c={C.ink2} grow>
                {s}
              </T>
            </View>
          ))}
        </View>
      </View>
      <Note icon="lock" style={{ marginTop: 16 }}>
        Raqamingiz sotuvchilarga avtomatik ko‘rsatilmaydi. U faqat kirish va xavfsizlik uchun kerak.
      </Note>
      <HRow wrap gap={4} style={{ marginTop: 16 }}>
        <Muted>Davom etib,</Muted>
        <Press href="/shartlar">
          <T s={13} w={700} c={C.link}>
            foydalanish shartlari
          </T>
        </Press>
        <Muted>va</Muted>
        <Press href="/maxfiylik">
          <T s={13} w={700} c={C.link}>
            maxfiylik siyosati
          </T>
        </Press>
        <Muted>ga rozilik bildirasiz.</Muted>
      </HRow>
      {cfg?.review && <Review onToken={finish} />}
      <Btn kind="ghost" block label="Hozircha kirmasdan davom etish" style={{ marginTop: 12 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
    </Screen>
  )
}

type Start = { poll: string; link: string; app: string }

function Telegram({ onToken }: { onToken: (t: string) => void }) {
  const [st, setSt] = useState<Start | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const start = async () => {
    setError(null)
    let s = st
    if (!s) {
      setBusy(true)
      const r = await post<Start>('auth/start')
      setBusy(false)
      if (!r.ok) return setError(r.error)
      s = r
      setSt(r)
    }
    // Telegram o‘rnatilmagan bo‘lsa — brauzerda t.me ochiladi.
    if (!(await open(s.app, ''))) await open(s.link)
  }

  useEffect(() => {
    if (!st) return
    let stop = false
    let running = false
    const tick = async () => {
      if (stop || running || AppState.currentState === 'background') return
      running = true
      const r = await post<{ status: string; token?: string }>('auth/status', { poll: st.poll, device: device() })
      running = false
      if (stop || !r.ok) return
      if (r.status === 'ok' && r.token) {
        stop = true
        onToken(r.token)
      } else if (['expired', 'used', 'rejected'].includes(r.status)) {
        stop = true
        setSt(null)
        setError(r.status === 'rejected' ? 'Kirish Telegram’da rad etildi.' : 'Kutish vaqti tugadi. Qaytadan bosing.')
      }
    }
    const iv = setInterval(tick, 2000)
    const sub = AppState.addEventListener('change', (s) => s === 'active' && tick())
    return () => {
      stop = true
      clearInterval(iv)
      sub.remove()
    }
  }, [st, onToken])

  return (
    <View>
      {st && (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 16 }}>
          <Spin />
          <View style={{ flex: 1 }}>
            <T w={700}>Telegram’da tasdiqlashni kutyapmiz…</T>
            <Muted>Botda “Start”, keyin “Raqamni yuborish” yoki “Ha, bu men”ni bosing va ilovaga qayting.</Muted>
          </View>
        </View>
      )}
      <Btn kind="telegram" block h={54} icon="send" busy={busy} label={st ? 'Telegram’ni qayta ochish' : 'Telegram orqali kirish'} onPress={start} />
      {st && (
        <HRow gap={4} wrap style={{ marginTop: 10, justifyContent: 'center' }}>
          <Muted>Telegram ochilmadimi?</Muted>
          <LinkBtn label="t.me orqali ochish" onPress={() => open(st.link)} />
        </HRow>
      )}
      <Err>{error}</Err>
    </View>
  )
}

function Apple({ onToken, onError }: { onToken: (t: string) => void; onError: (e: string | null) => void }) {
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={14}
      style={{ height: 54, marginTop: 12 }}
      onPress={async () => {
        onError(null)
        try {
          const c = await AppleAuthentication.signInAsync({ requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME] })
          const name = [c.fullName?.givenName, c.fullName?.familyName].filter(Boolean).join(' ')
          const r = await post<{ token: string }>('auth/apple', { identityToken: c.identityToken, code: c.authorizationCode, name, device: device() })
          if (r.ok) onToken(r.token)
          else onError(r.error)
        } catch (e) {
          if ((e as { code?: string }).code !== 'ERR_REQUEST_CANCELED') onError('Apple orqali kirib bo‘lmadi. Qayta urinib ko‘ring.')
        }
      }}
    />
  )
}

/** App Store / Google Play tekshiruvchilari uchun kod bilan kirish (serverda yoqilgandagina ko‘rinadi). */
function Review({ onToken }: { onToken: (t: string) => void }) {
  const [on, setOn] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const send = async () => {
    if (!code || busy) return
    setBusy(true)
    const r = await post<{ token: string }>('auth/review', { code: code.trim(), device: device() })
    setBusy(false)
    if (r.ok) onToken(r.token)
    else setError(r.error)
  }
  if (!on) return <LinkBtn label="Kod bilan kirish (Reviewer access)" c={C.muted} style={{ marginTop: 16, alignSelf: 'center' }} onPress={() => setOn(true)} />
  return (
    <Card style={{ marginTop: 16 }}>
      <Input value={code} onChangeText={setCode} placeholder="Access code" autoCapitalize="none" autoCorrect={false} secureTextEntry returnKeyType="go" onSubmitEditing={send} />
      <Err>{error}</Err>
      <Btn
        kind="outline"
        block
        label="Kirish"
        busy={busy}
        disabled={!code}
        style={{ marginTop: 10 }}
        onPress={send}
      />
    </Card>
  )
}
