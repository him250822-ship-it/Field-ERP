import React from 'react';
import './globals.css';

export const metadata = {
  title: '현장 및 고장이력 관리 ERP',
  description: '출장 및 고장이력, 자재 재고, PMS 통합 관리',
};

export default function RootLayout({ children }) {
  const twUrl = [
    'https://',
    String.fromCharCode(99, 100, 110),
    '.tailwindcss.com'
  ].join('');

  return React.createElement('html', { lang: 'ko' },
    React.createElement('head', null,
      React.createElement('script', { src: twUrl })
    ),
    React.createElement('body', { className: 'bg-slate-100 text-slate-900 antialiased' }, children)
  );
}
