# Cho‘ntakcha ilovasi

Expo SDK 58, expo-router. Ekranlar `src/app/`, umumiy qismlar `src/ui/`, server bilan aloqa `src/lib/`. `@shared/*` — saytning `web/lib` papkasi.

`ios/` va `android/` papkalari repoda yo‘q: ular `app.json` dan avtomatik yaratiladi. Sozlamani faqat `app.json` da o‘zgartiring.

## Ishga tushirish

```bash
npm install
npx expo start
```

Xarita uchun qo‘shimcha kod kerak, shuning uchun Expo Go’da emas, o‘z yig‘masida ochiladi: `npx expo run:android` yoki (Mac’da) `npx expo run:ios`.

Boshqa serverga ulash: `EXPO_PUBLIC_API_URL=https://… npx expo start`. Xarita rasmlari manbasi: `EXPO_PUBLIC_TILE_URL`.

## Do‘konga yig‘ish

```bash
npx eas-cli build --profile production --platform all
npx eas-cli submit --platform all
```

Sinov uchun APK: `npx eas-cli build --profile preview --platform android`.

Birinchi marta `npx eas-cli init` — u `app.json` ga `extra.eas.projectId` ni yozadi. Bildirishnomalar shusiz ishlamaydi.

## Qoidalar

- Ilovada obuna narxi, to‘lov usullari va to‘lovga havola ko‘rsatilmaydi (App Store 3.1.1 va Google Play to‘lov qoidasi). Matn sahifalarida `pay: true` savollar va `SUB_TERMS` ilovada yashiriladi.
- API javoblari turi: `web/lib/api-types.ts`. O‘rnatilgan eski ilovalar ishlab turishi uchun `/api/v1` dan maydon olib tashlamang, faqat qo‘shing.
