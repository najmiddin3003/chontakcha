import assert from 'node:assert/strict'
import { test } from 'node:test'
import { money, normalizePhone, priceShort, shortName } from '../lib/format.ts'
import { normText } from '../lib/text.ts'
import { photoAllowed } from '../lib/seller-types.ts'

test('narx va telefon yozuvi', () => {
  assert.equal(money(9390000).replace(/\s/g, ' '), '9 390 000')
  assert.equal(priceShort(9390000).replace(/\s/g, ' '), '9,39 mln')
  assert.equal(normalizePhone('90 123 45 67'), '+998901234567')
  assert.equal(normalizePhone('+7 900 123 45 67'), null)
  assert.equal(shortName('Aziz Rahimov'), 'Aziz R.')
})

test('bir xil mahsulot kirill va lotinda bitta guruhga tushadi', () => {
  assert.equal(normText('Гўшт 1 кг'), normText('Go‘sht 1 kg'))
  assert.equal(normText('Smartfon 128 GB'), 'smartfon 128gb')
})

test('rasm manzili: faqat o‘zimizning ombor', () => {
  for (const ok of ['https://abc123.public.blob.vercel-storage.com/l/x-1.jpg', '/api/files/l-abc123.jpg', '/api/files/b/l/abc-XyZ9.jpg', '/sample/phone.jpg']) assert.ok(photoAllowed(ok), ok)
  for (const no of ['https://evil.uz/a.jpg', '/api/files/b/../../etc/passwd.jpg', 'javascript:alert(1)', '/api/files/b/x/a.jpg']) assert.ok(!photoAllowed(no), no)
})
