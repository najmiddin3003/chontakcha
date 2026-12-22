import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Clipboard from 'expo-clipboard'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import * as Location from 'expo-location'
import { router, type Href } from 'expo-router'
import { Alert, Linking, Share } from 'react-native'
import { AREAS, haversineKm } from '@shared/geo'
import { toast } from '@/ui/toast'
import { clearCache, post, uploadForm } from './api'
import { disablePush } from './push'
import { getState, setPrefs, setToken } from './store'
import { isIOS, isWeb } from './theme'

export const go = (path: string) => router.push(path as Href)
export const replace = (path: string) => router.replace(path as Href)
export const loginHref = (next: string) => '/kirish?next=' + encodeURIComponent(next)

/** Kirgan bo‘lsa true; aks holda kirish sahifasini ochadi. */
export function needLogin(next: string): boolean {
  if (getState().token) return false
  go(loginHref(next))
  return true
}

export const back = (fallback = '/') => (router.canGoBack() ? router.back() : replace(fallback))

export async function open(url: string, fail = 'Bu havolani ochib bo‘lmadi') {
  try {
    await Linking.openURL(url)
    return true
  } catch {
    if (fail) toast(fail)
    return false
  }
}

export function call(phone: string, businessId: string, listingId?: string) {
  post('track', { type: 'call', businessId, listingId })
  open('tel:' + phone, 'Bu qurilmadan qo‘ng‘iroq qilib bo‘lmaydi')
}

/** Yo‘nalish: telefondagi xarita ilovasida, bo‘lmasa Yandex xaritada (saytdagi kabi). */
export async function route(lat: number, lng: number, businessId: string, listingId?: string) {
  post('track', { type: 'route', businessId, listingId })
  if (!isWeb && (await open(`yandexmaps://maps.yandex.ru/?rtext=~${lat},${lng}&rtt=auto`, ''))) return
  open(`https://yandex.uz/maps/?rtext=~${lat},${lng}&rtt=auto`)
}

export async function share(title: string, text: string, url: string, ids: { listingId?: string; businessId?: string }) {
  post('track', { type: 'share', ...ids })
  try {
    await Share.share(isIOS ? { title, message: text, url } : { title, message: `${text}\n${url}` })
  } catch {
    await Clipboard.setStringAsync(url)
    toast('Havola nusxalandi')
  }
}

export function confirm(title: string, text: string, yes: string, onYes: () => void) {
  if (isWeb) {
    if (window.confirm([title, text].filter(Boolean).join('\n'))) onYes()
    return
  }
  Alert.alert(title, text || undefined, [
    { text: 'Bekor', style: 'cancel' },
    { text: yes, style: 'destructive', onPress: onYes },
  ])
}

export async function position(): Promise<{ lat: number; lng: number } | null> {
  const p = await Location.requestForegroundPermissionsAsync().catch(() => null)
  if (!p?.granted) {
    toast(p && !p.canAskAgain ? 'Joylashuvga ruxsatni telefon sozlamalaridan yoqing' : 'Joylashuvga ruxsat berilmadi')
    return null
  }
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: 300000, requiredAccuracy: 200 })
    const pos = last ?? (await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), new Promise<null>((r) => setTimeout(() => r(null), 12000))]))
    if (pos) return { lat: pos.coords.latitude, lng: pos.coords.longitude }
  } catch {}
  toast('Joylashuv aniqlanmadi. GPS yoqilganini tekshiring.')
  return null
}

/** Eng yaqin hududni tanlaydi; xizmat hududidan uzoqda bo‘lsa — hudud markazidan hisoblanadi. */
export async function locateMe(): Promise<string | null> {
  const p = await position()
  if (!p) return null
  const d = (a: { lat: number; lng: number }) => haversineKm(p.lat, p.lng, a.lat, a.lng)
  const nearest = [...AREAS].sort((a, b) => d(a) - d(b))[0]
  const far = d(nearest) > 80
  if (far) toast('Siz xizmat hududidan uzoqdasiz — hudud markazidan hisoblaymiz')
  setPrefs({ area: nearest.id, loc: far ? null : p })
  return nearest.id
}

async function shrink(uri: string, max: number): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri)
  const img = await ctx.renderAsync()
  const big = Math.max(img.width, img.height)
  if (big > max) ctx.resize(img.width >= img.height ? { width: max } : { height: max })
  const out = big > max ? await ctx.renderAsync() : img
  return (await out.saveAsync({ compress: 0.82, format: SaveFormat.JPEG })).uri
}

async function upload(uri: string, kind: 'l' | 'b' | 'r', max: number): Promise<string> {
  let file: string
  try {
    file = await shrink(uri, max)
  } catch {
    throw new Error('Bu rasmni o‘qib bo‘lmadi. Boshqa rasm tanlang (JPG yoki PNG).')
  }
  const form = new FormData()
  form.append('kind', kind)
  if (isWeb) form.append('file', await (await fetch(file)).blob(), 'photo.jpg')
  else form.append('file', { uri: file, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob)
  return uploadForm(form)
}

/** Rasm tanlash (yoki suratga olish) va yuklash. Har bir tayyor rasm `onUrl` ga beriladi. */
export async function pickPhotos(o: { camera?: boolean; limit?: number; kind: 'l' | 'b' | 'r'; max?: number; onStart?: (n: number) => void; onUrl: (url: string) => void; onDone?: () => void }) {
  let res: ImagePicker.ImagePickerResult
  try {
    if (o.camera) {
      const p = await ImagePicker.requestCameraPermissionsAsync()
      if (!p.granted) return toast('Kameraga ruxsat berilmadi. Telefon sozlamalaridan yoqing.')
      res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
    } else {
      const limit = o.limit ?? 1
      res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsMultipleSelection: limit > 1, selectionLimit: limit, orderedSelection: limit > 1 })
    }
  } catch {
    return toast('Rasm tanlab bo‘lmadi')
  }
  if (res.canceled) return
  const files = res.assets.slice(0, o.limit ?? 1)
  o.onStart?.(files.length)
  for (const f of files) {
    try {
      o.onUrl(await upload(f.uri, o.kind, o.max ?? 1280))
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Rasm yuklanmadi')
    } finally {
      o.onDone?.()
    }
  }
}

/** Tugallanmagan yangi e’lon shu kalitda saqlanadi. */
export const DRAFT_KEY = 'ch_wizard_v1'

export async function signIn(token: string) {
  clearCache()
  await setToken(token)
}

/** Chiqish: server sessiyani va shu telefonning bildirishnoma kalitini o‘chiradi. */
export async function signOut(server = true) {
  if (server) await post('auth/logout')
  await disablePush()
  await AsyncStorage.removeItem(DRAFT_KEY).catch(() => {})
  clearCache()
  await setToken(null)
  router.dismissAll?.()
  replace('/')
}
