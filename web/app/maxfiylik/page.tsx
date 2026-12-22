import type { Metadata } from 'next'
import { StaticPage } from '@/components/StaticPage'

export const metadata: Metadata = { title: 'Maxfiylik siyosati' }

export default function PrivacyPage() {
  return (
    <StaticPage title="Maxfiylik siyosati">
      <p>Cho‘ntakcha (sayt va mobil ilova) faqat xizmat ishlashi uchun zarur ma’lumotlarni saqlaydi.</p>
      <h2>Qanday ma’lumot saqlanadi</h2>
      <ul>
        <li>Telefon raqamingiz va ismingiz — Telegram orqali kirganingizda, siz ruxsat bergan holda.</li>
        <li>iPhone ilovasida Apple orqali kirsangiz — ismingiz va Apple bergan raqamli belgi (elektron pochtangizni so‘ramaymiz).</li>
        <li>Mobil ilovada bildirishnomaga ruxsat bersangiz — telefoningizga xabar yuborish uchun kalit. Ilovadan chiqsangiz, o‘chiriladi.</li>
        <li>Saqlangan e’lonlar, kuzatilayotgan bizneslar, xabarlar, bandlar va izohlar.</li>
        <li>Tanlagan hududingiz. Joylashuvni aniqlashga ruxsat bersangiz — taxminiy koordinatalar faqat telefoningiz yoki brauzeringizda saqlanadi va masofani hisoblash uchun ishlatiladi.</li>
        <li>Sotuvchilar uchun: biznes ma’lumotlari, e’lonlar va rasmlar hamda anonim statistika (ko‘rishlar, qo‘ng‘iroq va yo‘nalish bosishlari soni).</li>
      </ul>
      <h2>Kim ko‘radi</h2>
      <p>Xaridorning telefon raqami sotuvchilarga avtomatik ko‘rsatilmaydi. Izohlarda ismingiz qisqartirilgan holda chiqadi (masalan, “Aziz R.”).</p>
      <p>Ma’lumotlaringiz uchinchi shaxslarga sotilmaydi va reklama uchun berilmaydi.</p>
      <p>Xizmat ishlashi uchun quyidagilardan foydalanamiz: Vercel va Neon (sayt va baza), Telegram (kirish va xabarlar), OpenStreetMap (xarita), Expo, Apple va Google (telefonga bildirishnoma).</p>
      <h2>Qancha saqlanadi</h2>
      <p>Suhbatlar oxirgi xabardan keyin 6 oy, bildirishnomalar 120 kun saqlanadi. Qolgan ma’lumotlar — hisobingiz o‘chirilguncha.</p>
      <h2 id="ochirish">Hisobni o‘chirish</h2>
      <p>Profil → Sozlamalar → “Akkauntni o‘chirish” orqali hisobingizni saytda ham, ilovada ham istalgan vaqt o‘chirasiz. Ism, telefon raqam, suhbatlar, bandlar, izohlar va saqlanganlar darhol va butunlay o‘chadi, biznes e’lonlari yashiriladi. Kira olmasangiz, Telegram botimizga yozing.</p>
    </StaticPage>
  )
}
