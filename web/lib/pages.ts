// Matnli sahifalar: sayt va mobil ilova bir xil matnni ko‘rsatadi.
export type Block = { h: string; id?: string } | { p: string } | { ul: string[] }

/** Obuna shartlari. Ilovada bu band ko‘rsatilmaydi (App Store va Google Play to‘lov qoidalari). */
export const SUB_TERMS = 'Obuna: birinchi oy bepul, keyin 17 000 so‘m/oy. Muddat tugagach 3 kunlik muhlat beriladi, so‘ng e’lonlar yashiriladi.'

export const PRIVACY: Block[] = [
  { p: 'Cho‘ntakcha (sayt va mobil ilova) faqat xizmat ishlashi uchun zarur ma’lumotlarni saqlaydi.' },
  { h: 'Qanday ma’lumot saqlanadi' },
  {
    ul: [
      'Telefon raqamingiz va ismingiz — Telegram orqali kirganingizda, siz ruxsat bergan holda.',
      'iPhone ilovasida Apple orqali kirsangiz — ismingiz va Apple bergan raqamli belgi (elektron pochtangizni so‘ramaymiz).',
      'Mobil ilovada bildirishnomaga ruxsat bersangiz — telefoningizga xabar yuborish uchun kalit. Ilovadan chiqsangiz, o‘chiriladi.',
      'Saqlangan e’lonlar, kuzatilayotgan bizneslar, xabarlar, bandlar va izohlar.',
      'Tanlagan hududingiz. Joylashuvni aniqlashga ruxsat bersangiz — taxminiy koordinatalar faqat telefoningiz yoki brauzeringizda saqlanadi va masofani hisoblash uchun ishlatiladi.',
      'Sotuvchilar uchun: biznes ma’lumotlari, e’lonlar va rasmlar hamda anonim statistika (ko‘rishlar, qo‘ng‘iroq va yo‘nalish bosishlari soni).',
    ],
  },
  { h: 'Kim ko‘radi' },
  { p: 'Xaridorning telefon raqami sotuvchilarga avtomatik ko‘rsatilmaydi. Izohlarda ismingiz qisqartirilgan holda chiqadi (masalan, “Aziz R.”).' },
  { p: 'Ma’lumotlaringiz uchinchi shaxslarga sotilmaydi va reklama uchun berilmaydi.' },
  { p: 'Xizmat ishlashi uchun quyidagilardan foydalanamiz: Vercel va Neon (sayt va baza), Telegram (kirish va xabarlar), OpenStreetMap (xarita), Expo, Apple va Google (telefonga bildirishnoma).' },
  { h: 'Qancha saqlanadi' },
  { p: 'Suhbatlar oxirgi xabardan keyin 6 oy, bildirishnomalar 120 kun saqlanadi. Qolgan ma’lumotlar — hisobingiz o‘chirilguncha.' },
  { h: 'Hisobni o‘chirish', id: 'ochirish' },
  { p: 'Profil → Sozlamalar → “Akkauntni o‘chirish” orqali hisobingizni saytda ham, ilovada ham istalgan vaqt o‘chirasiz. Ism, telefon raqam, suhbatlar, bandlar, izohlar va saqlanganlar darhol va butunlay o‘chadi, biznes e’lonlari yashiriladi. Kira olmasangiz, Telegram botimizga yozing.' },
]

export const TERMS: Block[] = [
  { p: 'Cho‘ntakcha — xaridorlar va mahalliy sotuvchilarni bog‘laydigan e’lonlar platformasi. Savdo xaridor va sotuvchi o‘rtasida bevosita amalga oshiriladi.' },
  { h: 'Sotuvchilar uchun' },
  {
    ul: [
      'E’londagi narx, rasm va ma’lumot haqiqiy bo‘lishi kerak. Narxlarni muntazam tasdiqlab turing.',
      'Taqiqlangan, soxta yoki boshqalarning huquqini buzadigan mahsulotlarni joylash mumkin emas.',
      SUB_TERMS,
    ],
  },
  { h: 'Xaridorlar uchun' },
  {
    ul: [
      'Xarid qilishdan oldin mahsulotni ko‘zdan kechiring. Oldindan pul o‘tkazishda ehtiyot bo‘ling.',
      'Izohlar haqiqiy tajribaga asoslangan bo‘lsin. Haqoratli izohlar o‘chiriladi.',
    ],
  },
  { h: 'Ma’muriyat huquqi' },
  { p: 'Qoidalarni buzgan e’lon yoki hisoblar ogohlantirishsiz yashirilishi yoki bloklanishi mumkin.' },
]

/** `pay` — obuna to‘loviga oid savol: do‘kon qoidalari sabab mobil ilovada ko‘rsatilmaydi. */
export const HELP: { q: string; a: string; pay?: boolean }[] = [
  { q: 'Cho‘ntakcha nima?', a: 'Chortoq va Namangan bo‘ylab yaqin do‘konlar, ustalar va xizmatlar narxlarini bir joyda solishtiradigan sayt. Bir xil mahsulotning qaysi do‘konda arzonroq va yaqinroq ekanini darhol ko‘rasiz.' },
  { q: 'Qanday kiraman?', a: '“Kirish” tugmasini bosing, keyin “Telegram orqali kirish”. Telegram’dagi botda “Start” va “Raqamni yuborish” (keyingi safar — “Ha, bu men”) tugmasini bosasiz — saytga qaytganingizda avtomatik kirasiz. Parol yoki SMS kerak emas.' },
  { q: 'Raqamim sotuvchilarga ko‘rinadimi?', a: 'Yo‘q. Xaridorning telefon raqami sotuvchilarga avtomatik ko‘rsatilmaydi. Sotuvchi bilan saytdagi chat orqali yozishasiz.' },
  { q: '“Eng arzon” va “Eng foydali” nimani anglatadi?', a: '“Eng arzon” — bir xil mahsulot yaqin atrofdagi do‘konlar ichida eng past narxda. “Eng foydali” — narx va masofani birga hisoblaganda eng qulay taklif: masalan, bir oz qimmatroq, lekin ancha yaqin.' },
  { q: '“Namuna” belgisi nima?', a: 'Sayt qanday ishlashini ko‘rsatish uchun qo‘yilgan namuna e’lonlar. Ularda chat va band qilish o‘chiq. Haqiqiy do‘konlar qo‘shilgach, namunalar olib tashlanadi.' },
  { q: 'Qanday e’lon beraman?', a: 'Pastki menyudagi “+ E’lon” tugmasini bosing: rasm qo‘shasiz, nomi va narxini yozasiz, ko‘rib chiqib “E’lon qilish”ni bosasiz. Birinchi e’londa biznes ma’lumotlari bir marta so‘raladi.' },
  { q: 'Obuna qancha turadi?', a: 'Birinchi oy bepul, keyin oyiga 17 000 so‘m. Muddat tugasa, 3 kunlik muhlat beriladi, so‘ng e’lonlar qidiruvda yashiriladi. To‘lov qilganingizdan keyin darhol qaytadi.', pay: true },
  { q: 'Narxni qanday yangilayman?', a: 'Biznes panelidagi “Narxlar hali to‘g‘rimi?” kartasida bir tugma bilan barcha narxlarni tasdiqlaysiz yoki o‘zgarganlarini yozasiz. Tasdiqlangan narx xaridorga “Narx bugun tasdiqlangan” belgisi bilan ko‘rinadi.' },
  { q: 'Band qilish qanday ishlaydi?', a: 'Xizmat sahifasida “Band qilish”ni bosing, sana va vaqtni tanlang. Sotuvchi tasdiqlagach, bildirishnoma keladi. To‘lov joyida qilinadi.' },
  { q: 'Noto‘g‘ri e’lon ko‘rsam-chi?', a: 'E’lon sahifasining pastidagi “Shikoyat qilish”ni bosing. Ma’muriyat tekshiradi.' },
  { q: 'Menga haqoratli xabar yozishsa-chi?', a: 'Suhbat tepasidagi “⋯” tugmasidan suhbatdoshni bloklang yoki shikoyat qiling. Bloklangan odam sizga yoza olmaydi.' },
]
