/** /.well-known/assetlinks.json — sayt havolalari Android’da ilovada ochilishi uchun. */
export function GET() {
  const { ANDROID_PACKAGE, ANDROID_CERT_SHA256 } = process.env
  if (!ANDROID_PACKAGE || !ANDROID_CERT_SHA256) return new Response(null, { status: 404 })
  return Response.json([
    { relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: ANDROID_CERT_SHA256.split(',').map((s) => s.trim()) } },
  ])
}
