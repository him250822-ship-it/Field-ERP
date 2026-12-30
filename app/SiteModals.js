'use client';
import React, { useState } from 'react';
import HistoryDetailModal from './HistoryDetailModal';
import NewSiteModal from './NewSiteModal';
import SiteUnitFilter from './SiteUnitFilter';
import SiteTimeline from './SiteTimeline';
import SiteEditForm from './SiteEditForm';

export { NewSiteModal };

export function SiteDetailView({ site, histories, options, onBack, onDelete, onRefresh, isAdmin }) {
  const [isEditing, setIsEditing] = useState(false);
  const [selectedHist, setSelectedHist] = useState(null);
  const [unitFilter, setUnitFilter] = useState('');

  const siteHistories = histories.filter(h => h.site_name === site.site_name);
  const partsUsedCount = siteHistories.filter(h => h.replaced_parts && h.replaced_parts.trim() !== '').length;

  return React.createElement('div', { className: 'bg-white p-5 rounded-xl border shadow-sm space-y-4' },
    React.createElement('div', { className: 'flex justify-between items-center' },
      React.createElement('button', { type: 'button', onClick: onBack, className: 'text-sm text-blue-600 font-bold' }, '← 현장 목록으로'),
      isAdmin && React.createElement('div', { className: 'flex gap-2' },
        React.createElement('button', { type: 'button', onClick: () => setIsEditing(!isEditing), className: 'text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg font-bold' }, isEditing ? '취소' : '정보 수정'),
        React.createElement('button', { type: 'button', onClick: e => onDelete(e, site.site_name), className: 'text-xs bg-red-50 text-red-600 px-3 py-1.5 rounded-lg font-bold' }, '삭제')
      )
    ),
    isEditing && isAdmin
      ? React.createElement(SiteEditForm, { site, onCancel: () => setIsEditing(false), onSaved: onRefresh, onBack, isAdmin })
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
    React.createElement(SiteTimeline, { siteHistories, unitFilter, onSelectHist: setSelectedHist }),
    selectedHist && React.createElement(HistoryDetailModal, { item: selectedHist, sites: [site], options, onClose: () => setSelectedHist(null), onSaved: onRefresh, isAdmin })
  );
}
