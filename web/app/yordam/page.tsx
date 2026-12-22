import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = { title: 'Yordam', description: 'Cho‘ntakcha haqida ko‘p so‘raladigan savollar.' };

export default function Help() {
  return (
    <Shell cats={false} tab="me" sheet="narrow">
    <div className="inner prose">
      <h1 className="mb16">Yordam</h1>
      <details><summary>Cho‘ntakcha nima?</summary>
      <p>Chortoq va Namangan bo‘ylab yaqin do‘konlar, ustalar va xizmatlar narxlarini bir joyda solishtiradigan sayt. Bir xil mahsulotning qaysi do‘konda arzonroq va yaqinroq ekanini darhol ko‘rasiz.</p></details>
      <details><summary>Qanday kiraman?</summary>
      <p>“Kirish” tugmasini bosing, keyin “Telegram orqali kirish”. Telegram’dagi botda “Start” va “Raqamni yuborish”ni bosasiz — saytga qaytganingizda avtomatik kirasiz. Parol yoki SMS kerak emas.</p></details>
      <details><summary>Raqamim sotuvchilarga ko‘rinadimi?</summary>
      <p>Yo‘q. Xaridorning telefon raqami sotuvchilarga avtomatik ko‘rsatilmaydi. Sotuvchi bilan saytdagi chat orqali yozishasiz.</p></details>
      <details><summary>“Eng arzon” va “Eng foydali” nimani anglatadi?</summary>
      <p>“Eng arzon” — bir xil mahsulot yaqin atrofdagi do‘konlar ichida eng past narxda. “Eng foydali” — narx va masofani birga hisoblaganda eng qulay taklif: masalan, bir oz qimmatroq, lekin ancha yaqin.</p></details>
      <details><summary>“Namuna” belgisi nima?</summary>
      <p>Sayt qanday ishlashini ko‘rsatish uchun qo‘yilgan namuna e’lonlar. Ularda chat va band qilish o‘chiq. Haqiqiy do‘konlar qo‘shilgach, namunalar olib tashlanadi.</p></details>
      <details><summary>Qanday e’lon beraman?</summary>
      <p>Pastki menyudagi “+ E’lon” tugmasini bosing: rasm qo‘shasiz, nomi va narxini yozasiz, ko‘rib chiqib “E’lon qilish”ni bosasiz. Birinchi e’londa biznes ma’lumotlari bir marta so‘raladi.</p></details>
      <details><summary>Obuna qancha turadi?</summary>
      <p>Birinchi oy bepul, keyin oyiga 17 000 so‘m. Muddat tugasa, 3 kunlik muhlat beriladi, so‘ng e’lonlar qidiruvda yashiriladi. To‘lov qilganingizdan keyin darhol qaytadi.</p></details>
      <details><summary>Narxni qanday yangilayman?</summary>
      <p>Biznes panelidagi “Narxlar hali to‘g‘rimi?” kartasida bir tugma bilan barcha narxlarni tasdiqlaysiz yoki o‘zgarganlarini yozasiz. Tasdiqlangan narx xaridorga “Narx bugun tasdiqlangan” belgisi bilan ko‘rinadi.</p></details>
      <details><summary>Band qilish qanday ishlaydi?</summary>
      <p>Xizmat sahifasida “Band qilish”ni bosing, sana va vaqtni tanlang. Sotuvchi tasdiqlagach, bildirishnoma keladi. To‘lov joyida qilinadi.</p></details>
      <details><summary>Noto‘g‘ri e’lon ko‘rsam-chi?</summary>
      <p>E’lon sahifasining pastidagi “Shikoyat qilish”ni bosing. Ma’muriyat tekshiradi.</p></details>
      <h2>Savolingiz qoldimi?</h2>
      <p>Telegram botimizga yozing yoki <Link className="link" href="/xabarlar">xabarlar</Link> bo‘limidan sotuvchiga murojaat qiling.</p>
    </div>
    </Shell>
  );
}
