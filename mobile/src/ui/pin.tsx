import { StyleSheet, View } from 'react-native'
import { C } from '@/lib/theme'
import { Grad, T } from './core'
import type { Point } from './geo'

export const TILE_URL = process.env.EXPO_PUBLIC_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export type MapProps = {
  points: Point[]
  center: { lat: number; lng: number }
  me?: { lat: number; lng: number } | null
  zoom?: number
  selected?: string | null
  onSelect?: (id: string) => void
  /** Joy tanlash rejimi: xaritaga bosilganda shu nuqta qaytadi. */
  pick?: { lat: number; lng: number } | null
  onPick?: (p: { lat: number; lng: number }) => void
  interactive?: boolean
  pad?: { top: number; bottom: number; side: number }
}

/** Narx belgisi (saytdagi `.pin`). */
export function Pin({ p, sel }: { p: Pick<Point, 'label' | 'tone' | 'title'>; sel?: boolean }) {
  const bg = sel ? C.navy : p.tone === 'cheap' ? C.green : p.tone === 'biz' ? C.mid : '#fff'
  const fg = sel || p.tone === 'cheap' || p.tone === 'biz' ? '#fff' : C.ink
  return (
    <View accessible accessibilityRole="button" accessibilityLabel={`${p.title || ''} ${p.label}`} style={{ paddingBottom: 6, alignItems: 'center' }}>
      <View style={{ position: 'absolute', bottom: 1, width: 10, height: 10, backgroundColor: bg, borderRightWidth: 1.5, borderBottomWidth: 1.5, borderColor: '#fff', transform: [{ rotate: '45deg' }] }} />
      <View style={{ height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: bg, borderWidth: 1.5, borderColor: '#fff', justifyContent: 'center', overflow: 'hidden', boxShadow: '0 3px 10px rgba(14,20,51,0.25)' }}>
        {p.tone === 'biz' && !sel && <Grad style={StyleSheet.absoluteFill} />}
        <T s={13} w={800} c={fg} lh={18} numberOfLines={1} maxFontSizeMultiplier={1}>
          {p.label}
        </T>
      </View>
    </View>
  )
}
export const PinDot = ({ cheap }: { cheap?: boolean }) => <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#fff', backgroundColor: cheap ? C.green : C.mid }} />
export const MeDot = () => (
  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(55,106,202,0.22)', alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: '#fff', backgroundColor: C.mid }} />
  </View>
)
