export const dynamic = 'force-dynamic'

type Manifest = { id: string; runtimeVersion: string }
// mobile/scripts/ota.mjs tayyorlagan ma’lumot; next.config.ts uni yig‘ish paytida shu yerga qo‘yadi.
const updates = JSON.parse(process.env.OTA_INDEX || '{}') as Record<string, Manifest | undefined>

/** O‘rnatilgan ilova “yangilanish bormi?” deb so‘raydi (expo-updates protokoli, 1-versiya). */
export function GET(req: Request) {
  const h = req.headers
  const headers = { 'expo-protocol-version': '1', 'expo-sfv-version': '0', 'cache-control': 'private, max-age=0' }
  const m = updates[h.get('expo-platform') || '']
  // Boshqa “qattiq” versiyadagi eski APK’ga mos kelmaydigan kod berilmaydi.
  if (!m || h.get('expo-runtime-version') !== m.runtimeVersion || h.get('expo-current-update-id')?.toLowerCase() === m.id) return new Response(null, { status: 204, headers })
  return Response.json(m, { headers })
}
