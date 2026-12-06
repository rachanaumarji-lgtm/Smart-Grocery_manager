
import type { Metadata, Viewport } from 'next';
import './globals.css';
import Header from '@/components/Header';
import PWARegister from '@/components/PWARegister';
export const metadata: Metadata = {
  title: 'Smart Grocery Manager',
  description:
    'Manage grocery lists, pantry stock and food expiry.',
    manifest: '/manifest.webmanifest',
icons: {
  icon: '/icons/icon-192.png',
  apple: '/icons/icon-192.png',
},
};
export const viewport: Viewport = {
  themeColor: '#166534',
};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main className="mx-auto max-w-6xl p-5 md:p-8">
          {children}
        </main>
        <PWARegister />
      </body>
    </html>
  );
}
