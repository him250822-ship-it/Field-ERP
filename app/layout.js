import './globals.css';

export const metadata = {
  title: '현장 및 고장이력 관리 ERP',
  description: '현장 관리 및 출장 고장이력 통합 시스템',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body className="bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
