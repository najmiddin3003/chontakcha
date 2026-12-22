/**
 * Havo orqali yangilanish: sayt Vercel’da yig‘ilayotganda ilovaning yangi kodini ham tayyorlab, web/public/ota ga qo‘yadi.
 * O‘rnatilgan ilovalar uni /api/ota orqali so‘raydi (expo-updates protokoli).
 * Bu yerdagi xato saytni to‘xtatmaydi: yangilanish chiqmaydi, ilovalar eski kodida ishlayveradi.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lock, nativeHash } from './native.mjs'

const root = join(fileURLToPath(import.meta.url), '../..')
const dist = join(root, 'dist-ota')
const out = join(root, '../web/public/ota')
const env = { ...process.env, CI: '1', NODE_ENV: 'production', EXPO_NO_TELEMETRY: '1', EXPO_OFFLINE: '1' }
const run = (cmd, args, opt = {}) => execFileSync(cmd, args, { cwd: root, env, stdio: 'inherit', timeout: 6 * 60e3, ...opt })
const sha = (b, enc) => createHash('sha256').update(b).digest(enc)
const TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', ttf: 'font/ttf', json: 'application/json' }

function lastChange() {
  try {
    const s = run('git', ['log', '-1', '--format=%H', '--', '.', '../web/lib'], { stdio: 'pipe' }).toString().trim()
    if (s) return s
  } catch {}
  return process.env.VERCEL_GIT_COMMIT_SHA || ''
}

function main() {
  rmSync(out, { recursive: true, force: true })
  if (process.env.VERCEL && process.env.VERCEL_ENV !== 'production') return console.log('[ota] sinov yig‘masi — o‘tkazib yuborildi')
  if (process.env.VERCEL) run('npm', ['ci', '--omit=dev', '--no-audit', '--no-fund'])
  const { runtimeVersion, saved } = lock()
  if (saved.hash !== nativeHash() || saved.runtimeVersion !== runtimeVersion)
    return console.warn('[ota] DIQQAT: ilovaning qattiq qismi o‘zgargan. Yangilanish chiqarilmadi. mobile/ ichida `npm run native` ni yuriting va yangi APK yig‘ing.')

  rmSync(dist, { recursive: true, force: true })
  run('npx', ['expo', 'export', '-p', 'android', '-p', 'ios', '--output-dir', dist])
  const expoClient = JSON.parse(run('npx', ['expo', 'config', '--type', 'public', '--json'], { stdio: ['ignore', 'pipe', 'inherit'] }).toString())
  const meta = JSON.parse(readFileSync(join(dist, 'metadata.json'), 'utf8')).fileMetadata
  const change = lastChange()
  const createdAt = new Date().toISOString()
  mkdirSync(out, { recursive: true })

  const asset = (path, ext) => {
    const buf = readFileSync(join(dist, path))
    const name = sha(buf, 'hex').slice(0, 32) + '.' + ext
    if (!existsSync(join(out, name))) copyFileSync(join(dist, path), join(out, name))
    return { hash: sha(buf, 'base64url'), key: path.split('/').pop().replace(/\.hbc$/, ''), contentType: TYPES[ext] || 'application/octet-stream', url: '/ota/' + name }
  }
  const index = {}
  for (const os of ['android', 'ios']) {
    const launchAsset = { ...asset(meta[os].bundle, 'hbc'), contentType: 'application/javascript' }
    const assets = meta[os].assets.map((a) => ({ ...asset(a.path, a.ext), fileExtension: '.' + a.ext }))
    // Mazmun o‘zgarmasa id ham o‘zgarmaydi — faqat sayt yangilanganda telefonlar qayta yuklab olmaydi.
    const h = sha([os, runtimeVersion, change, launchAsset.hash, ...assets.map((a) => a.hash)].join('|'), 'hex')
    const id = [h.slice(0, 8), h.slice(8, 12), '4' + h.slice(13, 16), '8' + h.slice(17, 20), h.slice(20, 32)].join('-')
    index[os] = { id, createdAt, runtimeVersion, launchAsset, assets, metadata: {}, extra: { expoClient } }
  }
  writeFileSync(join(out, 'index.json'), JSON.stringify(index))
  rmSync(dist, { recursive: true, force: true })
  console.log(`[ota] tayyor: runtime ${runtimeVersion}, android ${index.android.id}, ios ${index.ios.id}`)
}

try {
  main()
} catch (e) {
  rmSync(out, { recursive: true, force: true })
  console.error('[ota] yangilanish tayyorlanmadi, sayt odatdagidek chiqadi:', e?.message || e)
}
