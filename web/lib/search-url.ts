import type { Search } from './data';

/** Filtr holatini manzilga aylantiradi; standart qiymatlar yozilmaydi. */
export function searchUrl(s: Partial<Search>, patch: Partial<Search> = {}) {
  const a = { ...s, ...patch };
  const p = new URLSearchParams();
  for (const k of ['q', 'k', 'tur'] as const) if (a[k]) p.set(k, a[k]);
  if (a.saralash && a.saralash !== 'foydali') p.set('saralash', a.saralash);
  for (const k of ['km', 'min', 'max', 'reyting'] as const) if (a[k]) p.set(k, String(a[k]));
  for (const k of ['ochiq', 'mavjud', 'yetkazish'] as const) if (a[k]) p.set(k, '1');
  if (a.view) p.set('view', a.view);
  if (a.n && a.n > 24) p.set('n', String(a.n));
  return p.size ? `/qidiruv?${p}` : '/qidiruv';
}
