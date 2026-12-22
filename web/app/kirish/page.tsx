import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BackButton } from '@/components/Buttons';
import { Icon } from '@/components/Icon';
import { Shell } from '@/components/Shell';
import { TelegramLogin } from '@/components/TelegramLogin';
import { currentUser, safeNext } from '@/lib/auth';

export const metadata: Metadata = { title: 'Kirish' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  return (
    <Shell cats={false} footer={false} nav={false} sheet="nonav narrow2" top={<div className="mtop-row"><BackButton icon="x" /><span className="grow" /></div>}>
      <div className="inner">
        <div className="itile lg" style={{ marginTop: 6 }}><Icon name="phonedev" size={24} /></div>
        <h1 className="mt16">Cho‘ntakcha’ga kirish</h1>
        <p className="page-sub" style={{ fontSize: 15 }}>Telefon raqamingiz Telegram orqali tasdiqlanadi. Parol va SMS kod kerak emas.</p>
        <div className="auth-card mt20">
          <TelegramLogin next={next} />
          <div className="steps">
            <div><b className="n">1</b><span>“Telegram orqali kirish” tugmasini bosing — Telegram ochiladi.</span></div>
            <div><b className="n">2</b><span>Botda <b>Start</b>, keyin <b>“Raqamni yuborish”</b>ni bosing.</span></div>
            <div><b className="n">3</b><span>Saytga qayting — avtomatik kirasiz.</span></div>
          </div>
        </div>
        <div className="note mt16"><Icon name="lock" /><div>Raqamingiz sotuvchilarga avtomatik ko‘rsatilmaydi. U faqat kirish va xavfsizlik uchun kerak.</div></div>
        <p className="small muted mt16">SMS orqali kirish tez orada qo‘shiladi. Davom etib, <Link className="link" href="/shartlar">foydalanish shartlari</Link> va <Link className="link" href="/maxfiylik">maxfiylik siyosati</Link>ga rozilik bildirasiz.</p>
        <Link className="btn btn-ghost btn-block mt12" href="/">Hozircha kirmasdan davom etish</Link>
      </div>
    </Shell>
  );
}
