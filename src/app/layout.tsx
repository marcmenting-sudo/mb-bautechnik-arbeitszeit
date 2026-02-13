import './globals.css';
import React from 'react';

export const metadata = {
  title: 'MB Bautechnik – Arbeitszeit',
  description: 'Arbeitszeit erfassen (Magic Link)'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
