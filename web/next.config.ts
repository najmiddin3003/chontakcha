import { existsSync, readFileSync } from 'node:fs'
import type { NextConfig } from 'next'

const dev = process.env.NODE_ENV !== 'production'

// Sahifa faqat o‘z manbalaridan kod yuklaydi; rasmlar — sayt, Vercel Blob va OpenStreetMap’dan.
const csp = [
  `default-src 'self'`,
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: blob: https://*.tile.openstreetmap.org https://tile.openstreetmap.org https://*.public.blob.vercel-storage.com`,
  `font-src 'self' data:`,
  `connect-src 'self'${dev ? ' ws:' : ''}`,
  `object-src 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `frame-ancestors 'self'`,
].join('; ')

// Mobil ilova yangilanishi (mobile/scripts/ota.mjs). Fayl bo‘lmasa, ilovalarga “yangilik yo‘q” deyiladi.
const ota = 'public/ota/index.json'

const nextConfig: NextConfig = {
  env: { OTA_INDEX: existsSync(ota) ? readFileSync(ota, 'utf8') : '{}' },
  poweredByHeader: false,
  devIndicators: false,
  // PGlite faqat lokal ishlab chiqish uchun (DATABASE_URL bo‘lmaganda).
  serverExternalPackages: ['@electric-sql/pglite'],
  outputFileTracingExcludes: {
    '/*': ['./node_modules/@electric-sql/**/*', './.data/**/*'],
  },
  // Telegram, WhatsApp va boshqa botlar havola oldindan ko‘rinishini to‘liq olishi uchun.
  htmlLimitedBots:
    /TelegramBot|Twitterbot|facebookexternalhit|facebookcatalog|WhatsApp|Slackbot|Discordbot|LinkedInBot|Googlebot|Google-InspectionTool|bingbot|YandexBot|YandexImages|vkShare|SkypeUriPreview|Applebot/i,
  images: { unoptimized: true },
  async rewrites() {
    return [
      { source: '/.well-known/apple-app-site-association', destination: '/api/links/ios' },
      { source: '/.well-known/assetlinks.json', destination: '/api/links/android' },
    ]
  },
  async headers() {
    return [
      { source: '/ota/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(self), microphone=()' },
        ],
      },
    ]
  },
}

export default nextConfig
