import './globals.css';

export const metadata = {
  title: '현장 및 고장이력 관리 ERP',
  description: '출장 및 고장이력, 자재 재고, PMS 통합 관리',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <script src="https://tailwindcss.com"></script>
      </head>
      <body className="bg-slate-100 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
