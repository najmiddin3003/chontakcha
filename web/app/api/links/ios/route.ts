/** /.well-known/apple-app-site-association — sayt havolalari iPhone’da ilovada ochilishi uchun. */
export function GET() {
  const { APPLE_TEAM_ID, APPLE_BUNDLE_ID } = process.env
  if (!APPLE_TEAM_ID || !APPLE_BUNDLE_ID) return new Response(null, { status: 404 })
  return Response.json({ applinks: { details: [{ appIDs: [`${APPLE_TEAM_ID}.${APPLE_BUNDLE_ID}`], components: [{ '/': '/e/*' }, { '/': '/b/*' }] }] } })
}
