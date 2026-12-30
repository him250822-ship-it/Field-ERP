'use client';
import React, { useState } from 'react';
import { exportHistoriesToExcel } from './ExcelHelper';
import HistoryDetailModal from './HistoryDetailModal';
import SiteUnitFilter from './SiteUnitFilter';
import ExcelTab from './ExcelTab';
import BriefingBox from './BriefingBox';

const QUICK_KEYWORDS = ['IGBT', 'Fan', '차단기', '보드', '통신', '스택'];

export default function HistoriesTab({ mode, histories, sites, options, onUploaded, isAdmin }) {
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedMonths, setExpandedMonths] = useState({});

  if (mode === 'upload') {
    return React.createElement(ExcelTab, { histories, options, onUploaded, isAdmin });
  }

  const q = search.trim().toLowerCase();
  const matchedUnitSite = q.length >= 1
    ? (sites || []).find(s => s.unit_list && s.unit_list.trim() !== '' && s.site_name.toLowerCase().includes(q))
    : null;

  const filtered = histories.filter(h => {
    const matchText = h.site_name.toLowerCase().includes(q) || (h.category || '').toLowerCase().includes(q) ||
      (h.action_detail || '').toLowerCase().includes(q) || (h.replaced_parts || '').toLowerCase().includes(q) ||
      (h.unit_name || '').toLowerCase().includes(q);
    if (!matchText) return false;
    if (startDate && (h.event_date || '') < startDate) return false;
    if (endDate && (h.event_date || '') > endDate) return false;
    if (unitFilter) {
      const uText = (h.unit_name || '') + ' ' + (h.action_detail || '');
      if (!uText.includes(unitFilter)) return false;
    }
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
  const hasFilter = q.length > 0 || unitFilter !== '' || startDate !== '' || endDate !== '';
  const isMonthOpen = (ym) => expandedMonths[ym] !== undefined ? expandedMonths[ym] : hasFilter;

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
        React.createElement('input', {
          type: 'text', value: search, onChange: e => { setSearch(e.target.value); setUnitFilter(''); },
          placeholder: '현장명, Fault명(IGBT, Fan), 부품(차단기, 보드) 검색...', className: 'flex-1 border rounded-lg px-3 py-2 text-sm'
        }),
        React.createElement('button', { type: 'button', onClick: () => exportHistoriesToExcel(histories, startDate, endDate), className: 'bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap' }, '엑셀 내보내기')
      ),
      React.createElement('div', { className: 'flex flex-wrap gap-1.5 items-center pt-0.5' },
        React.createElement('span', { className: 'text-[11px] font-bold text-slate-500' }, '추천 브리핑:'),
        QUICK_KEYWORDS.map(kw => React.createElement('button', {
          key: kw, type: 'button',
          onClick: () => { setSearch(search === kw ? '' : kw); setUnitFilter(''); },
          className: 'px-2.5 py-0.5 rounded-full text-xs font-bold border ' + (search === kw ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 hover:bg-indigo-50')
        }, kw))
      ),
      matchedUnitSite && React.createElement('div', { className: 'pt-1' },
        React.createElement('p', { className: 'text-[11px] font-bold text-indigo-700 mb-1' }, '📌 [' + matchedUnitSite.site_name + '] 구역/호기 상세 필터'),
        React.createElement(SiteUnitFilter, { unitText: matchedUnitSite.unit_list, selectedUnit: unitFilter, onSelectUnit: setUnitFilter })
      ),
      React.createElement('div', { className: 'flex items-center gap-2 text-xs' },
        React.createElement('span', { className: 'text-slate-500 font-semibold whitespace-nowrap' }, '기간:'),
        React.createElement('input', { type: 'date', value: startDate, onChange: e => setStartDate(e.target.value), className: 'border rounded-lg px-2 py-1.5 flex-1' }),
        React.createElement('span', { className: 'text-slate-400' }, '~'),
        React.createElement('input', { type: 'date', value: endDate, onChange: e => setEndDate(e.target.value), className: 'border rounded-lg px-2 py-1.5 flex-1' }),
        (startDate || endDate || unitFilter || search) && React.createElement('button', { type: 'button', onClick: () => { setStartDate(''); setEndDate(''); setUnitFilter(''); setSearch(''); setExpandedMonths({}); }, className: 'text-red-500 font-bold px-1' }, '초기화')
      )
    ),
    !matchedUnitSite && React.createElement(BriefingBox, { keyword: search, filteredHistories: filtered, options, onSelectHist: setSelected }),
    monthKeys.map(ym => {
      const open = isMonthOpen(ym);
      return React.createElement('div', { key: ym, className: 'bg-white rounded-xl border shadow-sm overflow-hidden' },
        React.createElement('button', {
          type: 'button', onClick: () => setExpandedMonths(prev => ({ ...prev, [ym]: !open })),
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
              React.createElement('div', { className: 'flex items-center gap-2 flex-wrap' },
                React.createElement('span', { className: 'text-[11px] font-semibold text-slate-400 shrink-0' }, (h.event_date || '').slice(5)),
                React.createElement('span', { className: 'font-bold text-sm text-slate-900 truncate' }, h.site_name),
                h.unit_name && React.createElement('span', { className: 'text-[11px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold shrink-0' }, h.unit_name),
                h.category && React.createElement('span', { className: 'text-[11px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-medium shrink-0' }, h.category)
              ),
              React.createElement('p', { className: 'text-xs text-slate-500 truncate' }, (h.replaced_parts ? '[자재: ' + h.replaced_parts + '] ' : '') + (h.action_detail || '내용 없음'))
            ),
            React.createElement('span', { className: 'text-xs text-blue-600 font-bold shrink-0' }, '상세 ›')
          ))
        )
      );
    }),
    selected && React.createElement(HistoryDetailModal, { item: selected, sites, options, onClose: () => setSelected(null), onSaved: onUploaded, isAdmin })
  );
}
