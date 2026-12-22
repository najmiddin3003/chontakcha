import type { Metadata } from 'next';
import Link from 'next/link';
import { DeleteAccount } from '@/components/DeleteAccount';
import { Icon, type IconName } from '@/components/Icon';
import { Shell } from '@/components/Shell';
import { logout } from '@/lib/actions';
import { phonePretty } from '@/lib/format';
import { requireUser } from '@/lib/require-user';

export const metadata: Metadata = { title: 'Profil' };

const LINKS: [string, IconName, string][] = [
  ['/saqlanganlar', 'heart', 'Saqlanganlar'], ['/biznes', 'store', 'Biznes paneli'], ['/yordam', 'help', 'Yordam'],
  ['/maxfiylik', 'shield', 'Maxfiylik siyosati'], ['/shartlar', 'receipt', 'Foydalanish shartlari'],
];

export default async function ProfilePage() {
  const user = await requireUser('/profil');
  return (
    <Shell cats={false} footer={false} tab="me" sheet="narrow2"><div className="inner">
      <div className="card flex center gap12"><span className="avatar" style={{ background: '#376ACA' }}>{user.name[0].toUpperCase()}</span><div className="grow"><h3>{user.name}</h3><div className="muted small">{phonePretty(user.phone)}</div></div></div>
      <div className="list mt16">{LINKS.map(([href, icon, label]) => <Link key={href} className="row" href={href}><span className="itile"><Icon name={icon} /></span><span className="grow"><span className="t">{label}</span></span><Icon name="chev" /></Link>)}</div>
      <h2 className="mt24 mb12">Sozlamalar</h2>
      <div className="list">
        <form action={logout}><button type="submit" className="row"><span className="itile"><Icon name="logout" /></span><span className="grow"><span className="t">Chiqish</span></span></button></form>
        <DeleteAccount />
      </div>
    </div></Shell>
  );
}
