import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { GeistPixel } from 'geist/font/pixel/variable';
import { GeistPixelSquare, GeistPixelGrid, GeistPixelCircle, GeistPixelTriangle, GeistPixelLine } from 'geist/font/pixel';
import { GeistSerif, GeistSerifRegular, GeistSerifSquare, GeistSerifTriangle, GeistSerifHeart } from 'geist/font/serif';
import { StoreHeader } from '@/components/store-header';
import { StoreFooter } from '@/components/store-footer';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'byphixel — Objects for everyday imagination', template: '%s — byphixel' },
  description: 'Independent clothing, prints, accessories, and objects by byphixel.',
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // A per-request nonce requires a dynamic document so static HTML cannot be served with the wrong CSP nonce.
  await headers();
  const fontClasses = [GeistSans, GeistMono, GeistPixel, GeistPixelSquare, GeistPixelGrid, GeistPixelCircle, GeistPixelTriangle, GeistPixelLine, GeistSerif, GeistSerifRegular, GeistSerifSquare, GeistSerifTriangle, GeistSerifHeart].map((font) => font.variable).join(' ');

  return (
    <html lang="en" data-scroll-behavior="smooth" className={fontClasses}>
      <body id="page-top">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-accent focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ink">Skip to content</a>
        <StoreHeader />
        {children}
        <StoreFooter />
      </body>
    </html>
  );
}
