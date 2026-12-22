import { Image } from 'expo-image'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { C } from '@/lib/theme'
import { T } from './core'
import { declutter, fitView, px, unpx } from './geo'
import { MeDot, Pin, PinDot, TILE_URL, type MapProps } from './pin'

/** Brauzer uchun sodda (qo‘zg‘almas) xarita — faqat ishlab chiqishda ekranlarni tekshirish uchun. */
export function MapView({ points, center, me, zoom = 14, selected, onSelect, pick, onPick, pad }: MapProps) {
  const [s, setS] = useState({ w: 0, h: 0 })
  const v = fitView(points.length > 1 && me ? [...points, me] : points, { center, zoom }, s.w, s.h, pad)
  const z = Math.floor(v.zoom)
  const c = px(v.center, z)
  const at = (p: { lat: number; lng: number }) => {
    const q = px(p, z)
    return { x: q.x - c.x + s.w / 2, y: q.y - c.y + s.h / 2 }
  }
  const modes = declutter(points, z, selected)
  const tiles: { x: number; y: number }[] = []
  if (s.w) for (let x = Math.floor((c.x - s.w / 2) / 256); x * 256 < c.x + s.w / 2; x++) for (let y = Math.floor((c.y - s.h / 2) / 256); y * 256 < c.y + s.h / 2; y++) tiles.push({ x, y })
  const put = (p: { lat: number; lng: number }, dot?: boolean) => {
    const { x, y } = at(p)
    return { position: 'absolute' as const, left: x, top: y, transform: [{ translateX: '-50%' as const }, { translateY: dot ? ('-50%' as const) : ('-100%' as const) }] }
  }
  return (
    <Pressable
      style={{ flex: 1, backgroundColor: '#e8eef6', overflow: 'hidden' }}
      onLayout={(e) => setS({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onPress={(e) => onPick?.(unpx(c.x - s.w / 2 + e.nativeEvent.locationX, c.y - s.h / 2 + e.nativeEvent.locationY, z))}
    >
      {tiles.map((t) => (
        <Image key={`${t.x}/${t.y}`} source={TILE_URL.replace('{z}', String(z)).replace('{x}', String(t.x)).replace('{y}', String(t.y))} style={{ position: 'absolute', width: 256, height: 256, left: t.x * 256 - c.x + s.w / 2, top: t.y * 256 - c.y + s.h / 2 }} />
      ))}
      {me && (
        <View style={put(me, true)}>
          <MeDot />
        </View>
      )}
      {points.map((p) =>
        modes[p.id] === 'hid' ? null : (
          <Pressable key={p.id} onPress={() => onSelect?.(p.id)} style={put(p, modes[p.id] === 'dot')}>
            {modes[p.id] === 'dot' ? <PinDot cheap={p.tone === 'cheap'} /> : <Pin p={p} sel={p.id === selected} />}
          </Pressable>
        ),
      )}
      {pick && (
        <View style={put(pick)}>
          <Pin p={{ label: 'Do‘kon', tone: 'biz' }} />
        </View>
      )}
      <T s={10} c={C.ink2} style={{ position: 'absolute', right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 5 }}>
        © OpenStreetMap
      </T>
    </Pressable>
  )
}
