'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';
import { exportHistoriesToExcel, importExcelFile } from './ExcelHelper';

export default function HistoriesTab({ mode, histories, onUploaded }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  async function handleDelete(id) {
    if (!confirm('이 이력을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('histories').delete().eq('id', id);
    if (!error) { setSelected(null); onUploaded(); }
  }

  if (mode === 'upload') {
    return React.createElement('div', { className: 'space-y-4' },
      React.createElement('div', { className: 'bg-white p-6 rounded-xl border text-center space-y-3' },
        React.createElement('h2', { className: 'font-bold text-base' }, '기존 엑셀 파일(.xlsx) 전체 시트 자동 업로드'),
        React.createElement('p', { className: 'text-xs text-slate-500' }, '모든 시트(탭)의 현장과 이력을 자동으로 찾아 한 번에 등록합니다.'),
        React.createElement('label', { className: 'inline-block bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer' },
          '엑셀 파일 선택하기',
          React.createElement('input', { type: 'file', accept: '.xlsx,.xls,.csv', onChange: e => e.target.files[0] && importExcelFile(e.target.files[0], onUploaded), className: 'hidden' })
        )
      ),
      React.createElement('div', { className: 'bg-white p-6 rounded-xl border text-center space-y-3' },
        React.createElement('h2', { className: 'font-bold text-base text-emerald-700' }, 'ERP 데이터 엑셀 파일로 내려받기'),
        React.createElement('p', { className: 'text-xs text-slate-500' }, '등록된 전체 이력(' + histories.length + '건)을 엑셀 파일로 다운로드합니다.'),
        React.createElement('button', { type: 'button', onClick: () => exportHistoriesToExcel(histories), className: 'bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold' }, '엑셀로 내보내기 (.xlsx)')
      )
    );
  }

  const filtered = histories.filter(h =>
    h.site_name.toLowerCase().includes(search.toLowerCase()) ||
    (h.category || '').toLowerCase().includes(search.toLowerCase()) ||
    (h.action_detail || '').toLowerCase().includes(search.toLowerCase())
  );

  return React.createElement('div', { className: 'space-y-3' },
    React.createElement('div', { className: 'flex gap-2' },
      React.createElement('input', { type: 'text', value: search, onChange: e => setSearch(e.target.value), placeholder: '현장명, 고장증상, 조치내용 검색...', className: 'flex-1 border rounded-lg px-3 py-2 text-sm bg-white' }),
      React.createElement('button', { type: 'button', onClick: () => exportHistoriesToExcel(histories), className: 'bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap' }, '엑셀 내보내기')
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
      React.createElement('p', { className: 'text-xs text-blue-600 font-medium text-right' }, '눌러서 전체 내용 보기 →')
    )),
    selected && React.createElement('div', { className: 'fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50' },
      React.createElement('div', { className: 'bg-white rounded-xl p-5 w-full max-w-lg max-h-[85vh] overflow-y-auto space-y-3' },
        React.createElement('div', { className: 'flex justify-between items-start border-b pb-3' },
          React.createElement('div', null,
            React.createElement('h3', { className: 'font-bold text-base text-blue-700' }, selected.site_name),
            React.createElement('p', { className: 'text-xs text-slate-500' }, selected.event_date + ' · 모델: ' + (selected.model || '-'))
          ),
          React.createElement('button', { type: 'button', onClick: () => setSelected(null), className: 'text-sm font-bold text-slate-500' }, '✕ 닫기')
        ),
        React.createElement('div', { className: 'text-xs space-y-1 bg-slate-50 p-3 rounded-lg' },
          React.createElement('p', null, '• 서비스건: ' + (selected.category || '-')),
          React.createElement('p', null, '• 출장자: ' + ((selected.attendees || []).join(', ') || '-')),
          React.createElement('p', null, '• 교체부품: ' + (selected.replaced_parts || '-'))
        ),
        React.createElement('div', { className: 'text-xs text-slate-800 whitespace-pre-line bg-white border rounded-lg p-3 leading-relaxed' }, selected.action_detail || '내용 없음'),
        React.createElement('div', { className: 'flex gap-2 pt-2' },
          React.createElement('button', { type: 'button', onClick: () => handleDelete(selected.id), className: 'px-4 py-2 rounded-lg text-xs font-bold bg-red-50 text-red-600' }, '삭제'),
          React.createElement('button', { type: 'button', onClick: () => setSelected(null), className: 'flex-1 bg-blue-600 text-white py-2 rounded-lg text-xs font-bold' }, '확인')
        )
      )
    )
  );
}
