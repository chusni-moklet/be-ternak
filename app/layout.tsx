import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://be-ternak.smktelkom-mlg.sch.id'),
  title: 'be-ternak',
  description: 'Ekosistem Rantai Pasok & Formulasi Pakan Unggas AI',
  applicationName: 'Moklet Agritech',
  authors: [{ name: 'Moklet Agritech' }],
  keywords: [
    'be-ternak',
    'Moklet Agritech',
    'Pakan Ternak Alternatif',
    'Agroklimat',
    'GIS Peternakan',
    'Silase Jagung',
    'Ampas Tahu',
    'Ransum Ternak Presisi',
    'Peternak Unggas Layer Broiler',
  ],
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: 'https://be-ternak.smktelkom-mlg.sch.id',
    siteName: 'Moklet Agritech',
    title: 'be-ternak',
    description: 'Ekosistem Rantai Pasok & Formulasi Pakan Unggas AI',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'be-ternak — Ekosistem Rantai Pasok & Formulasi Pakan Unggas AI',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'be-ternak',
    description: 'Ekosistem Rantai Pasok & Formulasi Pakan Unggas AI',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#070d0b] text-slate-100">
        {children}
      </body>
    </html>
  );
}
