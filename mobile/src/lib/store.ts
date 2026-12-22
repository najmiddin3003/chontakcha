import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { useSyncExternalStore } from 'react'
import { AREAS, areaById } from '@shared/geo'
import { isWeb } from './theme'

/** Telefonda saqlanadigan holat: sessiya kaliti (himoyalangan xotirada), hudud va joylashuv. */
export type State = { ready: boolean; token: string | null; area: string; loc: { lat: number; lng: number } | null; seenIntro: boolean }

let state: State = { ready: false, token: null, area: AREAS[0].id, loc: null, seenIntro: false }
const subs = new Set<() => void>()
const PREFS = 'ch_prefs_v1'
const TOKEN = 'ch_token'

const secure = isWeb
  ? { get: () => AsyncStorage.getItem(TOKEN), set: (v: string) => AsyncStorage.setItem(TOKEN, v), del: () => AsyncStorage.removeItem(TOKEN) }
  : { get: () => SecureStore.getItemAsync(TOKEN), set: (v: string) => SecureStore.setItemAsync(TOKEN, v), del: () => SecureStore.deleteItemAsync(TOKEN) }

function update(p: Partial<State>) {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}

export const getState = () => state
export const useStore = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    getState,
    getState,
  )

export async function loadStore() {
  const [prefs, token] = await Promise.all([AsyncStorage.getItem(PREFS).catch(() => null), secure.get().catch(() => null)])
  let p: Partial<State> = {}
  try {
    p = JSON.parse(prefs || '{}')
  } catch {}
  update({ ready: true, token, area: areaById(p.area).id, loc: p.loc ?? null, seenIntro: Boolean(p.seenIntro) })
}

export function setPrefs(p: Partial<Pick<State, 'area' | 'loc' | 'seenIntro'>>) {
  update(p)
  const { area, loc, seenIntro } = state
  AsyncStorage.setItem(PREFS, JSON.stringify({ area, loc, seenIntro })).catch(() => {})
}

export async function setToken(token: string | null) {
  update({ token })
  await (token ? secure.set(token) : secure.del()).catch(() => {})
}
