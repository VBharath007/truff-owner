import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MAREN / FELVRA · Turf Arena Owner Portal',
  description: 'Luxury Arena and Resort Sports Management Workspace'
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
