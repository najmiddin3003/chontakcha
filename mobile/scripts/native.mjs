/**
 * Ilovaning “qattiq” qismi (iOS/Android kutubxonalari va app.json) izi.
 * Havo orqali faqat ekranlar va mantiq yangilanadi. Qattiq qism o‘zgarsa, yangi kod eski APK’da ishlamay qolishi mumkin —
 * shunda yangilanish chiqarilmaydi, avval `npm run native` va yangi APK kerak.
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '../..')
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))

export function nativeHash() {
  const nm = join(root, 'node_modules')
  const names = readdirSync(nm).flatMap((d) => (d.startsWith('@') ? readdirSync(join(nm, d)).map((s) => d + '/' + s) : d.startsWith('.') ? [] : [d]))
  const native = names
    .filter((n) => n === 'hermes-compiler' || ['android', 'ios', 'expo-module.config.json', 'ReactAndroid'].some((f) => existsSync(join(nm, n, f))))
    .map((n) => n + '@' + read(`node_modules/${n}/package.json`).version)
    .sort()
  const { version, runtimeVersion, description, web, ...app } = read('app.json').expo
  return createHash('sha256').update(JSON.stringify([native, app])).digest('hex').slice(0, 16)
}

export const lock = () => ({ runtimeVersion: read('app.json').expo.runtimeVersion, saved: read('native.lock.json') })

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hash = nativeHash()
  const old = existsSync(join(root, 'native.lock.json')) ? read('native.lock.json') : null
  const app = readFileSync(join(root, 'app.json'), 'utf8')
  const cur = JSON.parse(app).expo.runtimeVersion
  if (old?.hash === hash && old.runtimeVersion === cur) console.log('Qattiq qism o‘zgarmagan — yangi APK shart emas.')
  else {
    const next = old ? String(Number(cur) + 1) : cur
    writeFileSync(join(root, 'app.json'), app.replace(`"runtimeVersion": "${cur}"`, `"runtimeVersion": "${next}"`))
    writeFileSync(join(root, 'native.lock.json'), JSON.stringify({ runtimeVersion: next, hash }, null, 2) + '\n')
    console.log(`runtimeVersion: ${next}. Endi yangi APK/IPA yig‘ib tarqating.`)
  }
}
