'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';
import HistoryDetailModal from './HistoryDetailModal';
import NewSiteModal from './NewSiteModal';
import UnitPicker from './UnitPicker';
import SiteUnitFilter from './SiteUnitFilter';

export { NewSiteModal };

export function SiteDetailView({ site, histories, options, onBack, onDelete, onRefresh, isAdmin }) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ ...site });
  const [selectedHist, setSelectedHist] = useState(null);
  const [yearFilter, setYearFilter] = useState('전체');
  const [unitFilter, setUnitFilter] = useState('');

  const siteHistories = histories.filter(h => h.site_name === site.site_name);
  const years = Array.from(new Set(siteHistories.map(h => (h.event_date || '').slice(0, 4)).filter(Boolean))).sort((a, b) => b.localeCompare(a));

  const visibleHist = siteHistories.filter(h => {
    if (yearFilter !== '전체' && !(h.event_date || '').startsWith(yearFilter)) return false;
    if (unitFilter) {
      const uText = (h.unit_name || '') + ' ' + (h.action_detail || '');
      if (!uText.includes(unitFilter)) return false;
    }
    return true;
  });

  const partsUsedCount = siteHistories.filter(h => h.replaced_parts && h.replaced_parts.trim() !== '').length;

  async function handleUpdate(e) {
    e.preventDefault();
    const newName = (form.site_name || '').trim();
    if (!newName) return alert('현장명을 입력하세요.');

    const { error } = await supabase.from('sites').update({
      site_name: newName, region: form.region, address: form.address, model: form.model,
      service_type: form.service_type, replacement_status: form.replacement_status, note: form.note
    }).eq('id', site.id);

    if (!error) {
      // 현장명이 변경되었으면 기존 누적 이력들의 현장명도 한 번에 자동 연동 변경
      if (newName !== site.site_name) {
        await supabase.from('histories').update({ site_name: newName }).eq('site_name', site.site_name);
      }
      alert('현장 정보' + (newName !== site.site_name ? ' 및 누적 이력 현장명이 ' : '가 ') + '수정되었습니다!');
      setIsEditing(false);
      onRefresh();
      if (newName !== site.site_name) onBack();
    } else alert('오류 (중복된 현장명인지 확인하세요): ' + error.message);
  }

  return React.createElement('div', { className: 'bg-white p-5 rounded-xl border shadow-sm space-y-4' },
    React.createElement('div', { className: 'flex justify-between items-center' },
      React.createElement('button', { type: 'button', onClick: onBack, className: 'text-sm text-blue-600 font-bold' }, '← 현장 목록으로'),
      React.createElement('div', { className: 'flex gap-2' },
        React.createElement('button', { type: 'button', onClick: () => { setForm({ ...site }); setIsEditing(!isEditing); }, className: 'text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg font-bold' }, isEditing ? '취소' : '정보 수정'),
        isAdmin && React.createElement('button', { type: 'button', onClick: e => onDelete(e, site.site_name), className: 'text-xs bg-red-50 text-red-600 px-3 py-1.5 rounded-lg font-bold' }, '삭제')
      )
    ),
    isEditing
      ? React.createElement('form', { onSubmit: handleUpdate, className: 'bg-slate-50 p-4 rounded-xl border space-y-2.5' },
          React.createElement('div', null,
            React.createElement('p', { className: 'text-[11px] font-bold text-slate-600 mb-1' }, '현장명 (변경 시 기존 누적 이력도 자동 연동)'),
            React.createElement('input', { type: 'text', placeholder: '현장명', value: form.site_name || '', onChange: e => setForm({ ...form, site_name: e.target.value }), className: 'w-full border rounded p-2 text-sm font-bold bg-white', required: true })
          ),
          React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
            React.createElement('select', { value: form.service_type || '무상', onChange: e => setForm({ ...form, service_type: e.target.value }), className: 'border rounded p-2 text-sm bg-white' },
              React.createElement('option', { value: '무상' }, '무상 사이트'), React.createElement('option', { value: '유상' }, '유상 사이트')
            ),
            React.createElement('input', { type: 'text', placeholder: '제품 모델', value: form.model || '', onChange: e => setForm({ ...form, model: e.target.value }), className: 'border rounded p-2 text-sm bg-white' })
          ),
          React.createElement(UnitPicker, { siteName: site.site_name, unitListText: site.unit_list, selectedUnits: [], onChangeUnits: () => {}, manualUnit: '', onChangeManual: () => {}, onUnitSaved: onRefresh, isAdmin }),
          React.createElement('input', { type: 'text', placeholder: '현장 주소', value: form.address || '', onChange: e => setForm({ ...form, address: e.target.value }), className: 'w-full border rounded p-2 text-sm bg-white' }),
          React.createElement('input', { type: 'text', placeholder: '담당자 이메일 / 비고', value: form.note || '', onChange: e => setForm({ ...form, note: e.target.value }), className: 'w-full border rounded p-2 text-sm bg-white' }),
          React.createElement('input', { type: 'text', placeholder: '교체상황', value: form.replacement_status || '', onChange: e => setForm({ ...form, replacement_status: e.target.value }), className: 'w-full border rounded p-2 text-sm bg-white' }),
          React.createElement('button', { type: 'submit', className: 'w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-bold' }, '수정 저장')
        )
      : React.createElement('div', { className: 'border-b pb-3 space-y-1.5' },
          React.createElement('div', { className: 'flex justify-between items-center' },
            React.createElement('h2', { className: 'text-lg font-bold' }, site.site_name),
            React.createElement('span', { className: 'text-xs px-2.5 py-1 rounded font-bold bg-blue-100 text-blue-800' }, site.service_type)
          ),
          React.createElement('p', { className: 'text-xs text-slate-600' }, '모델: ' + (site.model || '-') + ' | 상태: ' + (site.replacement_status || '정상가동')),
          React.createElement(SiteUnitFilter, { unitText: site.unit_list, selectedUnit: unitFilter, onSelectUnit: setUnitFilter }),
          React.createElement('p', { className: 'text-xs text-slate-700 font-medium' }, '주소: ' + (site.address || '미등록')),
          site.note && React.createElement('p', { className: 'text-xs text-indigo-600' }, '이메일/비고: ' + site.note)
        ),
    React.createElement('div', { className: 'grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border text-center' },
      React.createElement('div', null, React.createElement('p', { className: 'text-[10px] text-slate-400' }, '누적 방문'), React.createElement('p', { className: 'text-sm font-extrabold text-blue-700' }, siteHistories.length + '회')),
      React.createElement('div', null, React.createElement('p', { className: 'text-[10px] text-slate-400' }, '자재 교체'), React.createElement('p', { className: 'text-sm font-extrabold text-amber-600' }, partsUsedCount + '건')),
      React.createElement('div', null, React.createElement('p', { className: 'text-[10px] text-slate-400' }, '최근 방문'), React.createElement('p', { className: 'text-xs font-bold text-slate-700 mt-0.5' }, siteHistories[0]?.event_date || '-'))
    ),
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
            key: h.id || i, onClick: () => setSelectedHist(h),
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
        ),
    selectedHist && React.createElement(HistoryDetailModal, { item: selectedHist, sites: [site], options, onClose: () => setSelectedHist(null), onSaved: onRefresh, isAdmin })
  );
}
