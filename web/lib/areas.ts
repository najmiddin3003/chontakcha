export const AREAS = [
  { id: 'chortoq', name: 'Chortoq', label: 'Chortoq markazi', lat: 41.069, lng: 71.819 },
  { id: 'namangan', name: 'Namangan', label: 'Namangan shahri', lat: 40.9983, lng: 71.6726 },
  { id: 'uychi', name: 'Uychi', label: 'Uychi markazi', lat: 41.0808, lng: 71.9233 },
  { id: 'uchqorgon', name: 'Uchqo‘rg‘on', label: 'Uchqo‘rg‘on markazi', lat: 41.1136, lng: 72.0794 },
] as const;

export type Area = (typeof AREAS)[number];
export type Point = { lat: number; lng: number };

export const areaById = (id?: string): Area => AREAS.find((a) => a.id === id) ?? AREAS[0];

export function distanceKm(a: Point, b: Point) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
