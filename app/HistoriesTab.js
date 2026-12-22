'use client';
import React, { useState } from 'react';
import { exportHistoriesToExcel, importExcelFile } from './ExcelHelper';
import HistoryDetailModal from './HistoryDetailModal';

export default function HistoriesTab({ mode, histories, onUploaded, isAdmin }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  if (mode === 'upload') {
    return React.createElement('div', { className: 'space-y-4' },
      isAdmin
        ? React.createElement('div', { className: 'bg-white p-6 rounded-xl border text-center space-y-3' },
            React.createElement('h2', { className: 'font-bold text-base' }, '기존 엑셀 파일(.xlsx) 전체 시트 자동 업로드'),
            React.createElement('p', { className: 'text-xs text-slate-500' }, '관리자 전용: 모든 시트의 현장과 이력을 자동으로 찾아 등록합니다.'),
            React.createElement('label', { className: 'inline-block bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer' },
              '엑셀 파일 선택하기',
              React.createElement('input', { type: 'file', onChange: e => { if (e.target.files[0]) { importExcelFile(e.target.files[0], onUploaded); e.target.value = ''; } }, className: 'hidden' })
            )
          )
        : React.createElement('div', { className: 'bg-slate-100 p-4 rounded-xl border text-center text-xs text-slate-500' },
            '🔒 엑셀 일괄 업로드는 데이터 충돌 방지를 위해 상단 [관리자모드] 잠금 해제 후 이용 가능합니다.'
          ),
      React.createElement('div', { className: 'bg-white p-6 rounded-xl border text-center space-y-3' },
        React.createElement('h2', { className: 'font-bold text-base text-emerald-700' }, '핵심 항목 엑셀 내려받기'),
        React.createElement('p', { className: 'text-xs text-slate-500' }, '날짜, 현장명, 인원, 소모자재, 이력내용 5가지 핵심 항목만 엑셀로 저장합니다.'),
        React.createElement('div', { className: 'flex items-center justify-center gap-2 max-w-sm mx-auto' },
          React.createElement('input', { type: 'date', value: startDate, onChange: e => setStartDate(e.target.value), className: 'border rounded-lg p-2 text-xs flex-1' }),
          React.createElement('span', { className: 'text-xs text-slate-400' }, '~'),
          React.createElement('input', { type: 'date', value: endDate, onChange: e => setEndDate(e.target.value), className: 'border rounded-lg p-2 text-xs flex-1' })
        ),
        React.createElement('div', { className: 'flex justify-center gap-2 pt-1' },
          (startDate || endDate) && React.createElement('button', { type: 'button', onClick: () => { setStartDate(''); setEndDate(''); }, className: 'border px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600' }, '날짜 초기화'),
          React.createElement('button', { type: 'button', onClick: () => exportHistoriesToExcel(histories, startDate, endDate), className: 'bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold' }, '엑셀로 내보내기 (.xlsx)')
        )
      )
    );
  }

  const filtered = histories.filter(h => {
    const matchText = h.site_name.toLowerCase().includes(search.toLowerCase()) ||
      (h.category || '').toLowerCase().includes(search.toLowerCase()) ||
      (h.action_detail || '').toLowerCase().includes(search.toLowerCase());
    if (!matchText) return false;
    if (startDate && (h.event_date || '') < startDate) return false;
    if (endDate && (h.event_date || '') > endDate) return false;
    return true;
  });

  return React.createElement('div', { className: 'space-y-3' },
    React.createElement('div', { className: 'bg-white p-3 rounded-xl border space-y-2' },
      React.createElement('div', { className: 'flex gap-2' },
        React.createElement('input', { type: 'text', value: search, onChange: e => setSearch(e.target.value), placeholder: '현장명, 고장증상, 조치내용 검색...', className: 'flex-1 border rounded-lg px-3 py-2 text-sm' }),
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
    filtered.map((h, idx) => React.createElement('div', {
      key: h.id || idx, onClick: () => setSelected(h),
      className: 'bg-white p-4 rounded-xl border shadow-sm hover:border-blue-500 cursor-pointer space-y-1.5'
    },
      React.createElement('div', { className: 'flex justify-between items-center' },
        React.createElement('span', { className: 'font-bold text-sm text-blue-700' }, h.site_name),
        React.createElement('span', { className: 'text-xs text-slate-500' }, h.event_date)
      ),
      React.createElement('p', { className: 'text-xs text-slate-700 line-clamp-2 bg-slate-50 p-2 rounded-lg' }, h.action_detail || '상세 내용 없음'),
      React.createElement('p', { className: 'text-xs text-blue-600 font-medium text-right' }, '눌러서 상세보기 / 수정 →')
    )),
    selected && React.createElement(HistoryDetailModal, { item: selected, onClose: () => setSelected(null), onSaved: onUploaded, isAdmin })
  );
}
