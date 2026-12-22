'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';
import { importAddressExcel, cleanExistingAddresses } from './ExcelHelper';
import { SiteDetailView, NewSiteModal } from './SiteModals';
import SiteMergeModal from './SiteMergeModal';

export default function SitesTab({ sites, histories, onRefresh, isAdmin }) {
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('전체');
  const [selectedName, setSelectedName] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showMerge, setShowMerge] = useState(false);

  const filtered = sites.filter(s => {
    const mSearch = s.site_name.toLowerCase().includes(search.toLowerCase()) || (s.address || '').includes(search);
    const mService = serviceFilter === '전체' || s.service_type === serviceFilter;
    return mSearch && mService;
  });

  async function deleteSite(e, siteName) {
    if (e) e.stopPropagation();
    if (!isAdmin) return alert('삭제는 관리자 모드에서만 가능합니다.');
    if (!confirm('[' + siteName + '] 현장을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('sites').delete().eq('site_name', siteName);
    if (!error) { if (selectedName === siteName) setSelectedName(null); onRefresh(); }
  }

  const selectedSite = sites.find(s => s.site_name === selectedName);
  if (selectedSite) {
    return React.createElement(SiteDetailView, {
      site: selectedSite, histories, onBack: () => setSelectedName(null), onDelete: deleteSite, onRefresh, isAdmin
    });
  }

  return React.createElement('div', { className: 'space-y-3' },
    React.createElement('div', { className: 'flex flex-wrap gap-1.5' },
      React.createElement('input', { type: 'text', value: search, onChange: e => setSearch(e.target.value), placeholder: '현장명 또는 주소 검색...', className: 'flex-1 min-w-[120px] border rounded-lg px-3 py-2 text-sm bg-white' }),
      React.createElement('select', { value: serviceFilter, onChange: e => setServiceFilter(e.target.value), className: 'border rounded-lg px-2 py-2 text-sm bg-white' },
        React.createElement('option', { value: '전체' }, '전체'),
        React.createElement('option', { value: '무상' }, '무상'),
        React.createElement('option', { value: '유상' }, '유상')
      ),
      isAdmin && React.createElement('button', { type: 'button', onClick: () => setShowMerge(true), className: 'bg-indigo-600 text-white px-2.5 py-2 rounded-lg text-xs font-bold' }, '현장통합'),
      isAdmin && React.createElement('button', { type: 'button', onClick: () => cleanExistingAddresses(sites, onRefresh), className: 'bg-amber-600 text-white px-2.5 py-2 rounded-lg text-xs font-bold' }, '주소/메일 분리'),
      isAdmin && React.createElement('label', { className: 'bg-emerald-600 text-white px-2.5 py-2 rounded-lg text-xs font-bold cursor-pointer flex items-center' },
        '주소엑셀',
        React.createElement('input', { type: 'file', onChange: e => { if (e.target.files[0]) { importAddressExcel(e.target.files[0], sites, onRefresh); e.target.value = ''; } }, className: 'hidden' })
      ),
      React.createElement('button', { type: 'button', onClick: () => setShowModal(true), className: 'bg-blue-600 text-white px-2.5 py-2 rounded-lg text-xs font-bold' }, '+ 신규')
    ),
    React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-3' },
      filtered.map((s, idx) => {
        const count = histories.filter(h => h.site_name === s.site_name).length;
        return React.createElement('div', { key: s.id || idx, onClick: () => setSelectedName(s.site_name), className: 'bg-white p-4 rounded-xl border shadow-sm hover:border-blue-500 cursor-pointer space-y-1' },
          React.createElement('div', { className: 'flex justify-between items-center gap-2' },
            React.createElement('span', { className: 'font-bold text-sm truncate' }, s.site_name),
            React.createElement('div', { className: 'flex items-center gap-1.5 shrink-0' },
              React.createElement('span', { className: 'text-xs px-2 py-0.5 rounded bg-slate-100 font-semibold' }, s.service_type),
              isAdmin && React.createElement('button', { type: 'button', onClick: e => deleteSite(e, s.site_name), className: 'text-xs px-2 py-0.5 rounded bg-red-50 text-red-600 font-bold' }, '삭제')
            )
          ),
          React.createElement('p', { className: 'text-xs text-slate-500' }, '모델: ' + (s.model || '-') + ' · 이력 ' + count + '건'),
          React.createElement('p', { className: 'text-xs text-slate-500 truncate' }, '주소: ' + (s.address || '미등록')),
          s.note && React.createElement('p', { className: 'text-xs text-indigo-600 truncate' }, '이메일: ' + s.note)
        );
      })
    ),
    showModal && React.createElement(NewSiteModal, { onClose: () => setShowModal(false), onSaved: onRefresh }),
    showMerge && React.createElement(SiteMergeModal, { sites, onClose: () => setShowMerge(false), onMerged: onRefresh })
  );
}
