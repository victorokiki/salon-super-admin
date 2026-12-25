import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import type { ReactNode } from 'react';
import { themeScript } from '@/lib/theme';
import './globals.css';

// Every page shows live, private information, so nothing is prepared ahead of time.
export const dynamic = 'force-dynamic';

const geist = Geist({ subsets: ['latin', 'latin-ext'], display: 'swap', variable: '--font' });

export const metadata: Metadata = {
  title: { default: 'Super Admin', template: '%s | Super Admin' },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-CA" className={geist.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
      </body>
    </html>
  );
}
