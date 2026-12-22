import type { Hours } from '@/db/schema';

const NBSP = '\u00a0';
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const DAYS = ['Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sh', 'Ya'];
const DAY_MS = 86_400_000;
/** O'zbekiston UTC+5, yozgi vaqt yo'q. */
const local = (d: Date) => new Date(d.getTime() + 5 * 3_600_000);

export const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);

/** Xaritadagi belgi uchun: 10 750 000 → "10,75 mln". */
export function shortMoney(n: number, unit = 'so‘m') {
  const per = unit.includes('/') ? unit.slice(unit.indexOf('/')) : '';
  const value = n >= 1_000_000 ? `${String(Math.round(n / 10_000) / 100).replace('.', ',')} mln` : money(n);
  return value + per;
}

export function distance(km: number) {
  if (km < 1) return `${Math.max(10, Math.round(km * 100) * 10)} m`;
  return `${String(km < 10 ? Math.round(km * 10) / 10 : Math.round(km)).replace('.', ',')} km`;
}

export function dayMonth(d: Date | string) {
  const x = typeof d === 'string' ? new Date(`${d}T00:00:00Z`) : local(d);
  return `${x.getUTCDate()}-${MONTHS[x.getUTCMonth()]}`;
}

export function daysAgo(d: Date, now = new Date()) {
  const n = Math.floor(local(now).getTime() / DAY_MS) - Math.floor(local(d).getTime() / DAY_MS);
  return n <= 0 ? 'bugun' : n === 1 ? 'kecha' : `${n} kun oldin`;
}

export const today = (now = new Date()) => local(now).toISOString().slice(0, 10);

export function hoursLabel(h: Hours) {
  const d = [...h.days].sort((a, b) => a - b);
  const run = d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  const days = d.length === 7 ? 'Har kuni' : run && d.length > 1 ? `${DAYS[d[0] - 1]}–${DAYS[d[d.length - 1] - 1]}` : d.map((x) => DAYS[x - 1]).join(', ');
  return `${days} ${h.open}–${h.close}`;
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

export function isOpen(h: Hours, now = new Date()) {
  const n = local(now);
  const day = n.getUTCDay() || 7;
  const m = n.getUTCHours() * 60 + n.getUTCMinutes();
  const [o, c] = [minutes(h.open), minutes(h.close)];
  if (c > o) return h.days.includes(day) && m >= o && m < c;
  // Yarim tundan o'tadigan ish vaqti: tungi qismi kechagi kunga tegishli.
  return (h.days.includes(day) && m >= o) || (h.days.includes(day === 1 ? 7 : day - 1) && m < c);
}

export const openLabel = (h: Hours, now = new Date()) =>
  isOpen(h, now) ? `Ochiq · ${h.close} gacha` : `Yopiq · ${h.open} da ochiladi`;

export function phonePretty(phone: string) {
  const m = phone.match(/^998(\d\d)(\d{3})(\d\d)(\d\d)$/);
  return m ? `+998 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : `+${phone}`;
}
