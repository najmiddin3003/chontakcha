import Link from 'next/link';
import { Empty, Shell } from '@/components/Shell';

export default function NotFound() {
  return (
    <Shell cats={false} footer={false} sheet="narrow">
      <div className="inner"><Empty icon="searchx" title="Sahifa topilmadi" text="E’lon o‘chirilgan yoki havola noto‘g‘ri bo‘lishi mumkin."><Link className="btn btn-primary" href="/">Bosh sahifaga</Link></Empty></div>
    </Shell>
  );
}
