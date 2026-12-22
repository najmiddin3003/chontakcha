import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distanceKm } from '../lib/areas';
import { daysAgo, distance, hoursLabel, isOpen, money, openLabel, shortMoney } from '../lib/format';
import { judge, productKey } from '../lib/ranking';
import { searchUrl } from '../lib/search-url';

const item = (id: string, price: number, km: number, inStock = true, productKey = 'a') => ({ id, price, km, inStock, productKey });
const at = (s: string) => new Date(`${s}+05:00`);

test('eng arzon: bir xil mahsulot kamida ikki do‘konda bo‘lsa', () => {
  const r = judge([item('x', 100, 1), item('y', 90, 2), item('z', 50, 1, true, 'b')]);
  assert.equal(r.get('y')!.cheapest, true);
  assert.equal(r.get('x')!.cheapest, false);
  assert.equal(r.get('z')!.cheapest, false, 'yolg‘iz taklif eng arzon emas');
});

test('tugagan mahsulot taqqoslashga kirmaydi', () => {
  const r = judge([item('x', 100, 1), item('y', 90, 2, false)]);
  assert.equal(r.get('x')!.cheapest, false);
  assert.equal(r.get('y')!.cheapest, false);
});

test('eng foydali: ozgina qimmat, lekin ancha yaqin', () => {
  const r = judge([item('ip', 9_390_000, 0.97), item('tm', 9_500_000, 0.54), item('az', 9_450_000, 0.79), item('mp', 9_700_000, 1.3)]);
  assert.deepEqual({ ...r.get('tm') }, { cheapest: false, best: true, offers: 4, nearerM: 430, extra: 110_000 });
  assert.equal([...r.values()].filter((v) => v.best).length, 1);
  assert.equal(judge([item('a', 100, 2), item('b', 120, 0.1)]).get('b')!.best, false, '20% qimmat — foydali emas');
});

test('mahsulot nomi apostrof va belgilardan qat’i nazar bir xil', () => {
  assert.equal(productKey('Go‘sht, 1 kg'), productKey("go'sht 1 KG"));
  assert.notEqual(productKey('Smartfon 128 GB'), productKey('Smartfon 256 GB'));
});

test('narx va masofa yozuvi', () => {
  assert.equal(money(10_750_000), '10\u00a0750\u00a0000');
  assert.equal(shortMoney(10_750_000), '10,75 mln');
  assert.equal(shortMoney(6000, 'so‘m/kg'), '6\u00a0000/kg');
  assert.equal(distance(0.336), '340 m');
  assert.equal(distance(1.24), '1,2 km');
  assert.equal(distance(distanceKm({ lat: 41.069, lng: 71.819 }, { lat: 41.0725, lng: 71.8235 })), '540 m');
});

test('ish vaqti, yarim tundan o‘tishi va dam olish kuni', () => {
  const club = { days: [1, 2, 3, 4, 5, 6, 7], open: '10:00', close: '02:00' };
  assert.equal(isOpen(club, at('2026-12-22T01:30:00')), true);
  assert.equal(isOpen(club, at('2026-12-22T02:00:00')), false);
  const salon = { days: [1, 2, 3, 4, 5, 6], open: '09:00', close: '20:00' };
  assert.equal(isOpen(salon, at('2026-12-20T12:00:00')), false, 'yakshanba');
  assert.equal(isOpen(salon, at('2026-12-21T12:00:00')), true);
  const late = { days: [6], open: '20:00', close: '03:00' };
  assert.equal(isOpen(late, at('2026-12-20T02:00:00')), true, 'shanba tungi smenasi yakshanbaga o‘tadi');
  assert.equal(hoursLabel(salon), 'Du–Sh 09:00–20:00');
  assert.equal(openLabel(salon, at('2026-12-21T12:00:00')), 'Ochiq · 20:00 gacha');
});

test('kun hisobi O‘zbekiston vaqti bo‘yicha', () => {
  assert.equal(daysAgo(at('2026-12-21T23:50:00'), at('2026-12-22T00:10:00')), 'kecha');
  assert.equal(daysAgo(at('2026-12-22T00:01:00'), at('2026-12-22T23:59:00')), 'bugun');
});

test('filtr manzili standart qiymatlarsiz', () => {
  assert.equal(searchUrl({ q: 'Pomidor', saralash: 'foydali', n: 24 }), '/qidiruv?q=Pomidor');
  assert.equal(searchUrl({ q: 'a' }, { k: 'food', ochiq: true }), '/qidiruv?q=a&k=food&ochiq=1');
});
