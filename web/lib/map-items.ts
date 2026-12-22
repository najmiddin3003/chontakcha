import type { MapItem } from '@/components/Maps';
import type { Offer } from './data';

export const toMapItems = (offers: Offer[]): MapItem[] => offers.map((o) => ({
  id: o.id, bizId: o.businessId, biz: o.biz.name, lat: o.biz.lat, lng: o.biz.lng, title: o.title, price: o.price, unit: o.unit,
  image: o.images[0], km: o.km, open: o.open, cheapest: o.cheapest,
}));
