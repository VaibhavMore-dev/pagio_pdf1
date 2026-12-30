import type { Metadata } from 'next';
import '@fontsource-variable/hanken-grotesk';
import './globals.css';
import { ServiceWorkerUpdater } from '@/components/system/ServiceWorkerUpdater';
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  title: 'Pagio — Convert photos to PDF online',
  description:
    'Convert photos to well-formatted A4 PDFs directly on your device. No account, no document upload.',
  openGraph: {
    title: 'Pagio — Convert photos to PDF online',
    description:
      'Convert photos to well-formatted A4 PDFs directly on your device. No account, no document upload.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pagio — Convert photos to PDF online',
    description:
      'Convert photos to well-formatted A4 PDFs directly on your device. No account, no document upload.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        {children}
        <ServiceWorkerUpdater />
        <Analytics />
      </body>
    </html>
  );
}
