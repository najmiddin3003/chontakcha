import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import { router, type Href } from 'expo-router'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { markStale, post } from './api'
import { useStore } from './store'
import { isWeb } from './theme'

const projectId = (): string | undefined => Constants.expoConfig?.extra?.eas?.projectId

if (!isWeb)
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  })

async function register(ask: boolean) {
  if (isWeb || !Device.isDevice || !projectId()) return
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'Bildirishnomalar', importance: AndroidImportance.HIGH })
  let p = await Notifications.getPermissionsAsync()
  if (!p.granted && ask && p.canAskAgain) p = await Notifications.requestPermissionsAsync()
  if (!p.granted) return
  const token = (await Notifications.getExpoPushTokenAsync({ projectId: projectId() })).data
  await post('me/push', { token, platform: Platform.OS })
}

/** Ruxsat so‘rash — faqat foydasi ko‘rinib turgan joyda (xabar yoki band yuborilganda, sozlamada). */
export const askPush = () => register(true).catch(() => {})
export const disablePush = async () => {
  if (!isWeb) await Notifications.setBadgeCountAsync(0).catch(() => {})
}

/** Kirgan foydalanuvchi uchun kalitni yangilab turadi va bosilgan bildirishnomani ochadi. */
export function usePush() {
  const { token } = useStore()
  useEffect(() => {
    if (token) register(false).catch(() => {})
  }, [token])
  useEffect(() => {
    if (isWeb) return
    const openLink = (r: Notifications.NotificationResponse | null) => {
      const link = r?.notification.request.content.data?.link
      if (typeof link === 'string' && /^\/(?!\/)/.test(link)) router.push(link as Href)
    }
    const last = Notifications.getLastNotificationResponse()
    if (last) {
      openLink(last)
      Notifications.clearLastNotificationResponse()
    }
    const a = Notifications.addNotificationResponseReceivedListener(openLink)
    const b = Notifications.addNotificationReceivedListener(markStale)
    return () => {
      a.remove()
      b.remove()
    }
  }, [])
}
