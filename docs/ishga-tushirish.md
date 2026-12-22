# Ishga tushirish tartibi

## 1. Sayt

1. Bazadan zaxira nusxa oling (Neon → Branches → Create branch).
2. Vercel → Settings → Build and Deployment → **Root Directory = `web`**; “Include source files outside of the Root Directory” yoqilgan bo‘lsin.
3. Vercel → Settings → Environment Variables: `SESSION_SECRET` (mavjud qiymatni o‘zgartirmang, aks holda hamma qayta kiradi), `CRON_SECRET`, `TELEGRAM_BOT_TOKEN`, `ADMIN_PHONES`. To‘liq ro‘yxat: `web/.env.example`.
4. Avval Preview’da tekshiring, keyin Production. Yangi jadval va ustunlar birinchi so‘rovda o‘zi qo‘shiladi, eski ma’lumotga tegilmaydi.
5. Tekshiruv: `https://<sayt>/api/v1/config` javob qaytaradi; Telegram orqali kirish; e’lon va rasm qo‘shish; `/admin` ochilishi.

Kunlik ish 6 oydan eski suhbatlarni o‘chiradi.

## 2. Ilova

1. expo.dev’da hisob oching, `mobile/` ichida `npx eas-cli init`.
2. **iPhone:** Apple Developer Program (yiliga 99 $). App Store Connect’da `uz.chontakcha.app` ilovasini oching. Vercel’ga `APPLE_BUNDLE_ID=uz.chontakcha.app`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`.
3. **Android:** Google Play Console (bir marta 25 $). Vercel’ga `ANDROID_PACKAGE=uz.chontakcha.app` va `ANDROID_CERT_SHA256` (Play Console → App integrity). Firebase’da loyiha ochib, FCM V1 kalitini `eas credentials` orqali qo‘shing — usiz Android’ga bildirishnoma bormaydi.
4. `npx eas-cli build --profile production --platform all`, so‘ng `npx eas-cli submit`.
5. Do‘kon sahifasi: maxfiylik `https://<sayt>/maxfiylik`, yordam `https://<sayt>/yordam`, ekran suratlari, tavsif.
6. Tekshiruvchilar uchun Vercel’ga `REVIEW_CODE` (kamida 12 belgi) qo‘ying va kodni do‘kon shaklidagi “Demo account” joyiga yozing. Tasdiqdan keyin olib tashlang.

`uz.chontakcha.app` nomini birinchi yuklashdan keyin o‘zgartirib bo‘lmaydi — boshqa nom kerak bo‘lsa, oldin `mobile/app.json` da almashtiring.

Ilova bir marta o‘rnatiladi, keyin GitHub’ga tushgan har o‘zgarish bilan o‘zi yangilanadi. Qachon yangi APK kerakligi: `mobile/README.md`, “O‘zi yangilanishi”.

## 3. Do‘kon talablari bo‘yicha tayyor joylar

- Hisobni ilova ichida o‘chirish: Profil → Sozlamalar.
- Shikoyat va bloklash: e’lon, izoh va chatda.
- iPhone’da Telegram bilan birga Apple orqali kirish.
- Ruxsatlar (joylashuv, kamera, rasmlar, bildirishnoma) faqat kerak paytda so‘raladi.
- Obuna narxi va to‘lov ilovada ko‘rsatilmaydi.

## 4. Diqqat

- OpenStreetMap’ning bepul xarita serveri katta yuklamaga mo‘ljallanmagan. Foydalanuvchi ko‘paysa, pullik xarita xizmatiga o‘ting va ilovani `EXPO_PUBLIC_TILE_URL` bilan qayta yig‘ing.
- Avval sayt, keyin ilova chiqariladi: ilova saytning yangi `/api/v1` qismi bilan ishlaydi.
