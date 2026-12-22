export const CATEGORIES = [
  { id: 'phone', name: 'Telefonlar', image: '/sample/phone.jpg' },
  { id: 'food', name: 'Oziq-ovqat', image: '/sample/tomato.jpg' },
  { id: 'tech', name: 'Maishiy texnika', short: 'Texnika', image: '/sample/washer.jpg' },
  { id: 'furniture', name: 'Mebel', image: '/sample/sofa.jpg' },
  { id: 'auto', name: 'Avtomobillar', short: 'Avtomobil', image: '/sample/car.jpg' },
  { id: 'leisure', name: 'Dam olish', image: '/sample/gamepad.jpg' },
  { id: 'beauty', name: 'Go‘zallik', image: '/sample/dryer.jpg' },
  { id: 'masters', name: 'Ustalar', image: '/sample/tools.jpg' },
  { id: 'housing', name: 'Uy-joy' },
  { id: 'education', name: 'Ta’lim' },
  { id: 'clothes', name: 'Kiyim-kechak' },
  { id: 'other', name: 'Boshqa' },
] as { id: string; name: string; short?: string; image?: string }[];

export const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? 'Boshqa';
