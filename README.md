# Cho‘ntakcha

Yaqin atrofdagi do‘konlar narxlarini solishtiradigan sayt va mobil ilova.

| Papka | Nima |
| --- | --- |
| `web/` | Sayt, admin paneli, ma’lumotlar bazasi va ilova uchun API (Next.js, Postgres). Batafsil: `web/README.md` |
| `mobile/` | iPhone va Android ilovasi (Expo, React Native). Batafsil: `mobile/README.md` |
| `docs/ishga-tushirish.md` | Internetga va do‘konlarga chiqarish tartibi |

Sayt va ilova bitta baza, bitta API (`/api/v1`) va umumiy qoidalardan (`web/lib`) foydalanadi: kategoriya, narx ko‘rinishi yoki matn bir joyda o‘zgartirilsa, ikkalasida ham o‘zgaradi.

## Kompyuterda ishga tushirish

Kerak: Node.js 22.18 yoki yangiroq.

```bash
cd web && npm install && npm run dev
```

```bash
cd mobile && npm install && npx expo start
```

## Tekshirish

```bash
cd web && npm run typecheck && npm test && npm run build && npm run test:e2e
```

```bash
cd mobile && npm run typecheck && npm run lint
```
