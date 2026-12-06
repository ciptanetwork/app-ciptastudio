import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CiptaPostStudio — Manajemen Brand & Konten Instagram',
  description:
    'Platform manajemen client, aset brand, analitik performa, dan pembuat desain konten Instagram terintegrasi Google Sheets & Google Flow AI.',
  openGraph: {
    title: 'CiptaPostStudio — Manajemen Brand & Konten Instagram',
    description:
      'Platform manajemen client, aset brand, analitik performa, dan pembuat desain konten Instagram terintegrasi Google Sheets & Google Flow AI.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CiptaPostStudio — Manajemen Brand & Konten Instagram',
    description:
      'Platform manajemen client, aset brand, analitik performa, dan pembuat desain konten Instagram terintegrasi Google Sheets & Google Flow AI.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#f8fafc] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
