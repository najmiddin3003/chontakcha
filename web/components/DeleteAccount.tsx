'use client';

import { useState, useTransition } from 'react';
import { deleteAccount } from '@/lib/actions';
import { Drawer } from './Drawer';
import { Icon } from './Icon';

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  return (
    <>
      <button type="button" className="row" onClick={() => setOpen(true)}><span className="itile"><Icon name="trash" /></span><span className="grow"><span className="t">Akkauntni o‘chirish</span></span></button>
      {open && (
        <Drawer title="Akkaunt o‘chirilsinmi?" onClose={() => setOpen(false)} footer={<>
          <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Bekor qilish</button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => start(() => deleteAccount())}>O‘chirish</button>
        </>}><p>Ismingiz, raqamingiz, saqlangan e’lonlar, izohlar va do‘koningiz butunlay o‘chiriladi. Buni qaytarib bo‘lmaydi.</p></Drawer>
      )}
    </>
  );
}
