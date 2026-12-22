# Cho‘ntakcha

Yaqin do‘konlar narxlarini solishtiradigan sayt va mobil ilova.

| Papka | Nima |
| --- | --- |
| `web/` | Sayt, ma’lumotlar bazasi va ilova uchun API (Next.js, PostgreSQL) |
| `mobile/` | iPhone va Android ilovasi (Expo, React Native) |

## Saytni o‘z kompyuteringizda ishga tushirish

Kerak: Node.js 24 va PostgreSQL 15+.

```bash
cd web
npm install
cp .env.example .env.local   # ichini to‘ldiring
npm run db:migrate           # jadvallarni yaratadi
npm run db:seed              # namuna do‘konlar (ixtiyoriy)
npm run dev
```

## Internetga chiqarish

1. PostgreSQL bazasini oching (masalan, Neon) va `DATABASE_URL` ni oling.
2. @BotFather’da yangi bot yarating.
3. `.env.example` dagi hamma qiymatni hosting sozlamalariga kiriting.
4. `npm run db:migrate` ni o‘sha baza bilan ishga tushiring.
5. Saytni joylang, so‘ng bir marta `npm run bot:webhook` ni ishga tushiring — shundan keyin Telegram orqali kirish ishlaydi.

Haqiqiy do‘konlar qo‘shilgach, namunalarni olib tashlash: `npm run db:seed -- --remove`

## Tekshirish

`npm run typecheck`, `npm test`, `npm run build`, so‘ng `npm run test:e2e` (bazada namunalar bo‘lishi kerak).

## Hali qilinmagan

Chat, band qilish, bildirishnomalar, e’lon joylash, biznes paneli, obuna to‘lovi va admin paneli. Ular o‘rnida “Tez orada” sahifasi turadi.
