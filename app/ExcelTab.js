'use client';
import React, { useState } from 'react';
import { exportHistoriesToExcel, importExcelFile, importPartsExcel, exportStockAuditExcel } from './ExcelHelper';

export default function ExcelTab({ histories, options, onUploaded, isAdmin }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  return React.createElement('div', { className: 'space-y-4' },
    isAdmin
      ? React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-3' },
          React.createElement('div', { className: 'bg-white p-5 rounded-xl border text-center space-y-2.5' },
            React.createElement('h2', { className: 'font-bold text-sm' }, '출장·고장 이력 엑셀 업로드'),
            React.createElement('p', { className: 'text-xs text-slate-500' }, '전체 시트의 현장과 과거 이력을 일괄 등록합니다.'),
            React.createElement('label', { className: 'inline-block bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer' },
              '이력 엑셀 선택',
              React.createElement('input', { type: 'file', onChange: e => { if (e.target.files[0]) { importExcelFile(e.target.files[0], onUploaded); e.target.value = ''; } }, className: 'hidden' })
            )
          ),
          React.createElement('div', { className: 'bg-white p-5 rounded-xl border text-center space-y-2.5' },
            React.createElement('h2', { className: 'font-bold text-sm text-amber-700' }, '부품(품명·모델명·재고) 엑셀 업로드'),
            React.createElement('p', { className: 'text-xs text-slate-500' }, '최신 재고 엑셀을 올리면 신품·탈거품 수량이 동기화됩니다.'),
            React.createElement('label', { className: 'inline-block bg-amber-600 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer' },
              '품명 엑셀 선택',
              React.createElement('input', { type: 'file', onChange: e => { if (e.target.files[0]) { importPartsExcel(e.target.files[0], onUploaded); e.target.value = ''; } }, className: 'hidden' })
            )
          )
        )
      : React.createElement('div', { className: 'bg-slate-100 p-4 rounded-xl border text-center text-xs text-slate-500' },
          '🔒 엑셀 일괄 업로드는 상단 [관리자모드] 잠금 해제 후 이용 가능합니다.'
        ),
    React.createElement('div', { className: 'bg-white p-6 rounded-xl border text-center space-y-3' },
      React.createElement('h2', { className: 'font-bold text-base text-emerald-700' }, '기간 지정 엑셀 내려받기 (이력 & 월말 재고실사)'),
      React.createElement('p', { className: 'text-xs text-slate-500' }, '기간을 선택하면 해당 월의 이력 또는 자재 사용·잔여 재고 현황을 엑셀로 저장합니다.'),
      React.createElement('div', { className: 'flex items-center justify-center gap-2 max-w-sm mx-auto' },
        React.createElement('input', { type: 'date', value: startDate, onChange: e => setStartDate(e.target.value), className: 'border rounded-lg p-2 text-xs flex-1' }),
        React.createElement('span', { className: 'text-xs text-slate-400' }, '~'),
        React.createElement('input', { type: 'date', value: endDate, onChange: e => setEndDate(e.target.value), className: 'border rounded-lg p-2 text-xs flex-1' })
      ),
      React.createElement('div', { className: 'flex flex-wrap justify-center gap-2 pt-1' },
        (startDate || endDate) && React.createElement('button', { type: 'button', onClick: () => { setStartDate(''); setEndDate(''); }, className: 'border px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600' }, '날짜 초기화'),
        React.createElement('button', { type: 'button', onClick: () => exportHistoriesToExcel(histories, startDate, endDate), className: 'bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold' }, '이력 엑셀 내보내기'),
        React.createElement('button', { type: 'button', onClick: () => exportStockAuditExcel(options, histories, startDate, endDate), className: 'bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold' }, '재고실사 엑셀 내보내기')
      )
    )
  );
}
