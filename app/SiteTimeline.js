'use client';
import React, { useState } from 'react';

export default function SiteTimeline({ siteHistories, unitFilter, onSelectHist }) {
  const [yearFilter, setYearFilter] = useState('전체');

  const years = Array.from(new Set(siteHistories.map(h => (h.event_date || '').slice(0, 4)).filter(Boolean))).sort((a, b) => b.localeCompare(a));
  const visibleHist = siteHistories.filter(h => {
    if (yearFilter !== '전체' && !(h.event_date || '').startsWith(yearFilter)) return false;
    if (unitFilter) {
      const uText = (h.unit_name || '') + ' ' + (h.action_detail || '');
      if (!uText.includes(unitFilter)) return false;
    }
    return true;
  });

  return React.createElement('div', { className: 'space-y-3' },
    years.length > 0 && React.createElement('div', { className: 'flex flex-wrap gap-1.5 items-center' },
      ['전체', ...years].map(yr => React.createElement('button', {
        key: yr, type: 'button', onClick: () => setYearFilter(yr),
        className: 'px-3 py-1 rounded-full text-xs font-bold border ' + (yearFilter === yr ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600')
      }, yr === '전체' ? '전체 (' + siteHistories.length + ')' : yr + '년')),
      unitFilter && React.createElement('span', { className: 'text-xs font-extrabold text-indigo-700 ml-1' }, '📌 ' + unitFilter + ' 이력 (' + visibleHist.length + '건)')
    ),
    visibleHist.length === 0
      ? React.createElement('p', { className: 'text-xs text-slate-400 py-6 text-center bg-slate-50 rounded-xl' }, unitFilter ? '[' + unitFilter + ']에 해당하는 이력이 없습니다.' : '등록된 이력이 없습니다.')
      : React.createElement('div', { className: 'relative pl-4 border-l-2 border-blue-200 space-y-2.5 ml-1' },
          visibleHist.map((h, i) => React.createElement('div', {
            key: h.id || i, onClick: () => onSelectHist(h),
            className: 'relative bg-slate-50 hover:bg-blue-50/70 p-3 rounded-xl border cursor-pointer transition-colors'
          },
            React.createElement('span', { className: 'absolute -left-[21px] top-4 w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-white' }),
            React.createElement('div', { className: 'flex justify-between items-center gap-2 mb-1' },
              React.createElement('div', { className: 'flex items-center gap-1.5 min-w-0 flex-wrap' },
                React.createElement('span', { className: 'text-xs font-extrabold text-blue-700 shrink-0' }, h.event_date),
                h.unit_name && React.createElement('span', { className: 'text-[11px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold shrink-0' }, h.unit_name),
                h.category && React.createElement('span', { className: 'text-[11px] bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded font-semibold shrink-0' }, h.category)
              ),
              React.createElement('span', { className: 'text-[11px] text-blue-600 font-bold shrink-0' }, '상세보기 ›')
            ),
            h.replaced_parts && React.createElement('p', { className: 'text-[11px] text-amber-700 font-semibold truncate mb-0.5' }, '🔧 ' + h.replaced_parts),
            React.createElement('p', { className: 'text-xs text-slate-600 line-clamp-1' }, h.action_detail || '내용 없음')
          ))
        )
  );
}
