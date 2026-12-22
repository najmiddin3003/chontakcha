import type { Point } from './areas';

/** Yandex Xaritada foydalanuvchi turgan joydan do'kongacha yo'l. */
export const routeUrl = (p: Point) => `https://yandex.uz/maps/?rtext=~${p.lat},${p.lng}&rtt=auto`;
