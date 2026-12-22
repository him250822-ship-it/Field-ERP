'use client';
import React, { useState } from 'react';
import { exportHistoriesToExcel, importExcelFile, importPartsExcel, exportStockAuditExcel } from './ExcelHelper';
import HistoryDetailModal from './HistoryDetailModal';

export default function HistoriesTab({ mode, histories, sites, options, onUploaded, isAdmin }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [collapsedMonths, setCollapsedMonths] = useState({});

  if (mode === 'upload') {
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

  const filtered = histories.filter(h => {
    const q = search.toLowerCase();
    const matchText = h.site_name.toLowerCase().includes(q) || (h.category || '').toLowerCase().includes(q) ||
      (h.action_detail || '').toLowerCase().includes(q) || (h.replaced_parts || '').toLowerCase().includes(q);
    if (!matchText) return false;
    if (startDate && (h.event_date || '') < startDate) return false;
    if (endDate && (h.event_date || '') > endDate) return false;
    return true;
  });

  const grouped = {};
  filtered.forEach(h => {
    const ym = (h.event_date || '날짜미상').slice(0, 7);
    if (!grouped[ym]) grouped[ym] = [];
    grouped[ym].push(h);
  });
  const monthKeys = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
  const partsCount = filtered.filter(h => h.replaced_parts && h.replaced_parts.trim() !== '').length;
  const uniqueSitesCount = new Set(filtered.map(h => h.site_name)).size;
  const isMonthOpen = (ym, idx) => collapsedMonths[ym] !== undefined ? collapsedMonths[ym] : (idx < 2 || search.length > 0);

  return React.createElement('div', { className: 'space-y-3' },
    React.createElement('div', { className: 'grid grid-cols-3 gap-2 text-center' },
      React.createElement('div', { className: 'bg-white p-2.5 rounded-xl border shadow-sm' },
        React.createElement('p', { className: 'text-[11px] text-slate-400' }, '조회 이력'),
        React.createElement('p', { className: 'text-base font-extrabold text-blue-700' }, filtered.length + '건')
      ),
      React.createElement('div', { className: 'bg-white p-2.5 rounded-xl border shadow-sm' },
        React.createElement('p', { className: 'text-[11px] text-slate-400' }, '자재 교체'),
        React.createElement('p', { className: 'text-base font-extrabold text-amber-600' }, partsCount + '건')
      ),
      React.createElement('div', { className: 'bg-white p-2.5 rounded-xl border shadow-sm' },
        React.createElement('p', { className: 'text-[11px] text-slate-400' }, '방문 현장'),
        React.createElement('p', { className: 'text-base font-extrabold text-slate-800' }, uniqueSitesCount + '곳')
      )
    ),
    React.createElement('div', { className: 'bg-white p-3 rounded-xl border shadow-sm space-y-2' },
      React.createElement('div', { className: 'flex gap-2' },
        React.createElement('input', { type: 'text', value: search, onChange: e => setSearch(e.target.value), placeholder: '현장명, 증상, 자재, 조치내용 검색...', className: 'flex-1 border rounded-lg px-3 py-2 text-sm' }),
        React.createElement('button', { type: 'button', onClick: () => exportHistoriesToExcel(histories, startDate, endDate), className: 'bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap' }, '엑셀 내보내기')
      ),
      React.createElement('div', { className: 'flex items-center gap-2 text-xs' },
        React.createElement('span', { className: 'text-slate-500 font-semibold whitespace-nowrap' }, '기간:'),
        React.createElement('input', { type: 'date', value: startDate, onChange: e => setStartDate(e.target.value), className: 'border rounded-lg px-2 py-1.5 flex-1' }),
        React.createElement('span', { className: 'text-slate-400' }, '~'),
        React.createElement('input', { type: 'date', value: endDate, onChange: e => setEndDate(e.target.value), className: 'border rounded-lg px-2 py-1.5 flex-1' }),
        (startDate || endDate) && React.createElement('button', { type: 'button', onClick: () => { setStartDate(''); setEndDate(''); }, className: 'text-red-500 font-bold px-1' }, '초기화')
      )
    ),
    monthKeys.map((ym, idx) => {
      const open = isMonthOpen(ym, idx);
      return React.createElement('div', { key: ym, className: 'bg-white rounded-xl border shadow-sm overflow-hidden' },
        React.createElement('button', {
          type: 'button',
          onClick: () => setCollapsedMonths(prev => ({ ...prev, [ym]: !open })),
          className: 'w-full flex justify-between items-center px-4 py-3 bg-slate-50 hover:bg-slate-100 border-b text-left'
        },
          React.createElement('span', { className: 'font-bold text-sm text-slate-800' }, (open ? '▼ ' : '▶ ') + ym + '월 이력'),
          React.createElement('span', { className: 'text-xs font-bold bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full' }, grouped[ym].length + '건')
        ),
        open && React.createElement('div', { className: 'divide-y' },
          grouped[ym].map((h, i) => React.createElement('div', {
            key: h.id || i, onClick: () => setSelected(h),
            className: 'p-3.5 hover:bg-blue-50/50 cursor-pointer flex justify-between items-center gap-3'
          },
            React.createElement('div', { className: 'min-w-0 flex-1 space-y-1' },
              React.createElement('div', { className: 'flex items-center gap-2' },
                React.createElement('span', { className: 'text-[11px] font-semibold text-slate-400 shrink-0' }, (h.event_date || '').slice(5)),
                React.createElement('span', { className: 'font-bold text-sm text-slate-900 truncate' }, h.site_name),
                h.category && React.createElement('span', { className: 'text-[11px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-medium shrink-0' }, h.category)
              ),
              React.createElement('p', { className: 'text-xs text-slate-500 truncate' },
                (h.replaced_parts ? '[자재: ' + h.replaced_parts + '] ' : '') + (h.action_detail || '내용 없음')
              )
            ),
            React.createElement('span', { className: 'text-xs text-blue-600 font-bold shrink-0' }, '상세 ›')
          ))
        )
      );
    }),
        selected && React.createElement(HistoryDetailModal, { item: selected, sites, options, onClose: () => setSelected(null), onSaved: onUploaded, isAdmin })
  );
}
