/** Xarita hisob-kitobi (Web Merkator, 256 px plitkalar — saytdagi Leaflet bilan bir xil masshtab). */
export type LL = { lat: number; lng: number }
export type Point = LL & { id: string; label: string; tone?: 'default' | 'cheap' | 'biz'; title?: string }
export type View = { center: LL; zoom: number }

export function px(p: LL, zoom: number): { x: number; y: number } {
  const k = 256 * 2 ** zoom
  const s = Math.min(0.9999, Math.max(-0.9999, Math.sin((p.lat * Math.PI) / 180)))
  return { x: ((p.lng + 180) / 360) * k, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * k }
}
export function unpx(x: number, y: number, zoom: number): LL {
  const k = 256 * 2 ** zoom
  const n = Math.PI - (2 * Math.PI * y) / k
  return { lng: (x / k) * 360 - 180, lat: (Math.atan(Math.sinh(n)) * 180) / Math.PI }
}

/** Hamma nuqta sig‘adigan ko‘rinish. */
export function fitView(points: LL[], fallback: View, w: number, h: number, pad = { top: 56, bottom: 48, side: 56 }): View {
  if (!points.length) return fallback
  if (points.length === 1) return { center: points[0], zoom: Math.max(fallback.zoom, 15) }
  const a = points.map((p) => px(p, 0))
  const x0 = Math.min(...a.map((p) => p.x)), x1 = Math.max(...a.map((p) => p.x))
  const y0 = Math.min(...a.map((p) => p.y)), y1 = Math.max(...a.map((p) => p.y))
  const zx = Math.log2(Math.max(40, w - pad.side * 2) / Math.max(1e-9, x1 - x0))
  const zy = Math.log2(Math.max(40, h - pad.top - pad.bottom) / Math.max(1e-9, y1 - y0))
  const zoom = Math.max(3, Math.min(16, zx, zy))
  const shift = (pad.bottom - pad.top) / 2 / 2 ** zoom
  return { zoom, center: unpx((x0 + x1) / 2, (y0 + y1) / 2 + shift, 0) }
}

export type Mode = 'pin' | 'dot' | 'hid'
/** Ustma-ust tushgan narx belgilarini nuqtaga aylantiradi: avval tanlangan, keyin eng arzon. */
export function declutter(points: Point[], zoom: number, selected?: string | null): Record<string, Mode> {
  type Box = { l: number; r: number; t: number; b: number }
  const hit = (a: Box, b: Box, g: number) => a.l < b.r + g && a.r > b.l - g && a.t < b.b + g && a.b > b.t - g
  const rank = (p: Point) => (p.id === selected ? 2 : p.tone === 'cheap' ? 1 : 0)
  const taken: Box[] = []
  const out: Record<string, Mode> = {}
  const dots: [Point, Box][] = []
  for (const p of [...points].sort((a, b) => rank(b) - rank(a))) {
    const { x, y } = px(p, zoom)
    const w = p.label.length * 7.6 + 23
    const box = { l: x - w / 2, r: x + w / 2, t: y - 36, b: y - 6 }
    if (taken.some((t) => hit(box, t, 3))) dots.push([p, { l: x - 7, r: x + 7, t: y - 7, b: y + 7 }])
    else {
      taken.push(box)
      out[p.id] = 'pin'
    }
  }
  for (const [p, box] of dots) out[p.id] = taken.some((t) => hit(box, t, 1)) ? 'hid' : 'dot'
  return out
}
