import { Camera, Layer, Map, Marker, RasterSource, type CameraRef, type MapRef } from '@maplibre/maplibre-react-native'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'
import { open } from '@/lib/actions'
import { C, shadow } from '@/lib/theme'
import { Icon, Press, T } from './core'
import { declutter, fitView, type View as V } from './geo'
import { MeDot, Pin, PinDot, TILE_URL, type MapProps } from './pin'

const EMPTY_STYLE = { version: 8 as const, sources: {}, layers: [{ id: 'bg', type: 'background' as const, paint: { 'background-color': '#e8eef6' } }] }

/** Xarita: OpenStreetMap plitkalari + narx belgilari. MapLibre masshtabi Leaflet’nikidan 1 ga kichik. */
export function MapView(props: MapProps) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  return (
    <View style={{ flex: 1, backgroundColor: '#e8eef6', overflow: 'hidden' }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size && size.h > 0 && <Inner {...props} size={size} />}
      <Pressable accessibilityRole="link" onPress={() => open('https://www.openstreetmap.org/copyright')} style={{ position: 'absolute', right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 5, paddingVertical: 1 }}>
        <T s={10} c={C.ink2} maxFontSizeMultiplier={1}>
          © OpenStreetMap
        </T>
      </Pressable>
    </View>
  )
}

function Inner({ points, center, me, zoom = 14, selected, onSelect, pick, onPick, interactive = true, pad, size }: MapProps & { size: { w: number; h: number } }) {
  const cam = useRef<CameraRef>(null)
  const map = useRef<MapRef>(null)
  const view = useMemo<V>(() => {
    const all = points.length > 1 && me ? [...points, me] : points
    return fitView(all, { center, zoom }, size.w, size.h, pad)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, center.lat, center.lng, me?.lat, me?.lng, size.w, size.h])
  const [first] = useState(view)
  const [z, setZ] = useState(view.zoom)
  const seen = useRef(view)
  useEffect(() => {
    if (seen.current === view) return
    seen.current = view
    cam.current?.easeTo({ center: [view.center.lng, view.center.lat], zoom: view.zoom - 1, duration: 300 })
  }, [view])
  const modes = useMemo(() => declutter(points, z, selected), [points, z, selected])
  const by = async (d: number) => {
    const s = await map.current?.getViewState()
    if (s) cam.current?.easeTo({ center: s.center, zoom: s.zoom + d, duration: 200 })
  }
  return (
    <>
      <Map
        ref={map}
        style={{ flex: 1 }}
        mapStyle={EMPTY_STYLE}
        attribution={false}
        logo={false}
        compass={false}
        touchRotate={false}
        touchPitch={false}
        dragPan={interactive}
        touchZoom={interactive}
        doubleTapZoom={interactive}
        androidView="texture"
        onPress={onPick ? (e) => onPick({ lng: e.nativeEvent.lngLat[0], lat: e.nativeEvent.lngLat[1] }) : undefined}
        onRegionDidChange={(e) => setZ(Math.round((e.nativeEvent.zoom + 1) * 4) / 4)}
      >
        <Camera ref={cam} initialViewState={{ center: [first.center.lng, first.center.lat], zoom: first.zoom - 1 }} minZoom={3} maxZoom={18} />
        <RasterSource id="osm" tiles={[TILE_URL]} tileSize={256} maxzoom={19}>
          <Layer id="osm" type="raster" />
        </RasterSource>
        {me ? (
          <Marker key="me" id="me" lngLat={[me.lng, me.lat]} anchor="center">
            <MeDot />
          </Marker>
        ) : (
          <></>
        )}
        {points
          .filter((p) => modes[p.id] !== 'hid')
          .map((p) => {
            const dot = modes[p.id] === 'dot'
            return (
              <Marker key={p.id + (dot ? '.' : '')} id={p.id} lngLat={[p.lng, p.lat]} anchor={dot ? 'center' : 'bottom'} onPress={onSelect ? () => onSelect(p.id) : undefined}>
                {dot ? <PinDot cheap={p.tone === 'cheap'} /> : <Pin p={p} sel={p.id === selected} />}
              </Marker>
            )
          })}
        {pick ? (
          <Marker key={`pick${pick.lat},${pick.lng}`} id="pick" lngLat={[pick.lng, pick.lat]} anchor="bottom">
            <Pin p={{ label: 'Do‘kon', tone: 'biz' }} />
          </Marker>
        ) : (
          <></>
        )}
      </Map>
      {interactive && (
        <View style={[{ position: 'absolute', right: 12, top: 12, backgroundColor: '#fff', borderRadius: 12 }, shadow]}>
          {([1, -1] as const).map((d) => (
            <Press key={d} onPress={() => by(d)} accessibilityLabel={d > 0 ? 'Kattalashtirish' : 'Kichiklashtirish'} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderTopWidth: d > 0 ? 0 : 1, borderTopColor: C.line }}>
              <Icon name={d > 0 ? 'plus' : 'minus'} size={18} />
            </Press>
          ))}
        </View>
      )}
    </>
  )
}
