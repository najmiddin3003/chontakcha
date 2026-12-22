import type { Metadata } from 'next';
import Link from 'next/link';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = { title: 'Obuna', description: 'Birinchi oy bepul, keyin oyiga 17 000 so‘m.' };

export default function PricingPage() {
  return (
    <Shell cats={false} footer={false} sheet="narrow2"><div className="inner">
      <h1>Obuna narxi</h1>
      <div className="subcard mt16"><div className="eyebrow g">Cho‘ntakcha Business</div><div className="big">17{'\u00a0'}000 <small>so‘m / oy</small></div><p>Birinchi oy bepul. Karta talab qilinmaydi.</p><img className="mark" src="/brand/logo_mark_white.webp" alt="" /></div>
      <Link className="btn btn-primary btn-block mt16" href="/biznes/elon/yangi">Birinchi e’lonni joylash</Link>
    </div></Shell>
  );
}
