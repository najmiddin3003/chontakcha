import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { NavTracker, Toaster } from '@/components/Toaster';
import './globals.css';

const title = 'Cho‘ntakcha — yaqin atrofdagi narxlar';
const description = 'Chortoq va Namangan bo‘ylab yaqin do‘konlar narxlarini bir joyda solishtiring: mahsulotlar, xizmatlar va bizneslar.';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
  title: { default: title, template: '%s · Cho‘ntakcha' },
  description,
  applicationName: 'Cho‘ntakcha',
  openGraph: { title, description, locale: 'uz_UZ', type: 'website', images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Cho‘ntakcha' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] },
  icons: { icon: '/icon-192.png', apple: '/icon-192.png' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#376ACA' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="uz"><body>{children}<NavTracker /><Toaster /></body></html>;
}
