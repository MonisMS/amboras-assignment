import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Amboras Analytics',
  description: 'Store analytics dashboard for Amboras merchants',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-gray-50 text-gray-900">{children}</body>
    </html>
  );
}
