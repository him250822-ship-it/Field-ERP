'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';

export default function SitesTab({ sites, histories, onRefresh }) {
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('전체');
  const [selectedSite, setSelectedSite] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [newSite, setNewSite] = useState({
    site_name: '', region: '', address: '', model: '', service_type: '무상', replacement_status: '정상가동'
  });

  const filtered = sites.filter(s => {
    const mSearch = s.site_name.toLowerCase().includes(search.toLowerCase()) || (s.region || '').includes(search);
    const mService = serviceFilter === '전체' || s.service_type === serviceFilter;
    return mSearch && mService;
  });

  async function saveSite(e) {
    e.preventDefault();
    if (!newSite.site_name.trim()) return alert('현장명을 입력하세요.');
    const { error } = await supabase.from('sites').insert([newSite]);
    if (!error) {
      alert('신규 현장이 등록되었습니다!');
      setNewSite({ site_name: '', region: '', address: '', model: '', service_type: '무상', replacement_status: '정상가동' });
      setShowModal(false);
      onRefresh();
    } else alert('오류: ' + error.message);
  }

  if (selectedSite) {
    const siteHistories = histories.filter(h => h.site_name === selectedSite.site_name);
    return React.createElement('div', { className: 'bg-white p-5 rounded-xl border space-y-4' },
      React.createElement('button', { type: 'button', onClick: () => setSelectedSite(null), className: 'text-xs text-blue-600 font-bold' }, '← 현장 목록으로 돌아가기'),
      React.createElement('div', { className: 'border-b pb-3' },
        React.createElement('div', { className: 'flex justify-between items-center' },
          React.createElement('h2', { className: 'text-lg font-bold' }, selectedSite.site_name),
          React.createElement('span', { className: 'text-xs px-2 py-0.5 rounded font-bold bg-blue-100 text-blue-800' }, selectedSite.service_type)
        ),
        React.createElement('p', { className: 'text-xs text-slate-500 mt-1' }, '모델: ' + (selectedSite.model || '-') + ' | 교체상황: ' + (selectedSite.replacement_status || '-')),
        React.createElement('p', { className: 'text-xs text-slate-500' }, '주소: ' + (selectedSite.address || '-'))
      ),
      React.createElement('h3', { className: 'font-bold text-sm' }, '과거 고장/출장 이력 (' + siteHistories.length + '건)'),
      React.createElement('div', { className: 'space-y-2' },
        siteHistories.map(h => React.createElement('div', { key: h.id, className: 'p-3 bg-slate-50 rounded-lg border text-xs space-y-1' },
          React.createElement('div', { className: 'flex justify-between font-bold text-slate-700' },
            React.createElement('span', null, h.event_date + ' · ' + (h.category || '일반')),
            React.createElement('span', null, '출장자: ' + (h.attendees || []).join(', '))
          ),
          React.createElement('p', { className: 'whitespace-pre-line text-slate-600' }, h.action_detail)
        ))
      )
    );
  }

  return React.createElement('div', { className: 'space-y-3' },
    React.createElement('div', { className: 'flex gap-2' },
      React.createElement('input', { type: 'text', value: search, onChange: e => setSearch(e.target.value), placeholder: '현장명 또는 지역 검색...', className: 'flex-1 border rounded-lg px-3 py-2 text-sm bg-white' }),
      React.createElement('select', { value: serviceFilter, onChange: e => setServiceFilter(e.target.value), className: 'border rounded-lg px-2 text-sm bg-white' },
        React.createElement('option', { value: '전체' }, '전체'),
        React.createElement('option', { value: '무상' }, '무상'),
        React.createElement('option', { value: '유상' }, '유상')
      ),
      React.createElement('button', { type: 'button', onClick: () => setShowModal(true), className: 'bg-blue-600 text-white px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap' }, '+ 신규현장')
    ),
    React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-3' },
      filtered.map(s => React.createElement('div', { key: s.id, onClick: () => setSelectedSite(s), className: 'bg-white p-4 rounded-xl border hover:border-blue-400 cursor-pointer space-y-1' },
        React.createElement('div', { className: 'flex justify-between items-center' },
          React.createElement('span', { className: 'font-bold text-sm' }, s.site_name),
          React.createElement('span', { className: 'text-xs px-2 py-0.5 rounded font-semibold bg-slate-100 text-slate-800' }, s.service_type)
        ),
        React.createElement('p', { className: 'text-xs text-slate-500' }, '모델: ' + (s.model || '-') + ' · 상태: ' + (s.replacement_status || '정상가동')),
        React.createElement('p', { className: 'text-xs text-slate-400 truncate' }, s.address || '주소 미등록')
      ))
    ),
    showModal && React.createElement('div', { className: 'fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50' },
      React.createElement('form', { onSubmit: saveSite, className: 'bg-white rounded-xl p-5 w-full max-w-md space-y-3' },
        React.createElement('h3', { className: 'font-bold text-base' }, '신규 현장 등록'),
        React.createElement('input', { type: 'text', placeholder: '현장명 (예: 당진_KG스틸_2M)', value: newSite.site_name, onChange: e => setNewSite({ ...newSite, site_name: e.target.value }), className: 'w-full border rounded p-2 text-sm', required: true }),
        React.createElement('input', { type: 'text', placeholder: '지역 (예: 충남 당진)', value: newSite.region, onChange: e => setNewSite({ ...newSite, region: e.target.value }), className: 'w-full border rounded p-2 text-sm' }),
        React.createElement('input', { type: 'text', placeholder: '현장 상세주소', value: newSite.address, onChange: e => setNewSite({ ...newSite, address: e.target.value }), className: 'w-full border rounded p-2 text-sm' }),
        React.createElement('input', { type: 'text', placeholder: '제품 모델 (예: 2M)', value: newSite.model, onChange: e => setNewSite({ ...newSite, model: e.target.value }), className: 'w-full border rounded p-2 text-sm' }),
        React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
          React.createElement('select', { value: newSite.service_type, onChange: e => setNewSite({ ...newSite, service_type: e.target.value }), className: 'border rounded p-2 text-sm' },
            React.createElement('option', { value: '무상' }, '무상 사이트'),
            React.createElement('option', { value: '유상' }, '유상 사이트')
          ),
          React.createElement('input', { type: 'text', placeholder: '교체상황 (예: 정상가동)', value: newSite.replacement_status, onChange: e => setNewSite({ ...newSite, replacement_status: e.target.value }), className: 'border rounded p-2 text-sm' })
        ),
        React.createElement('div', { className: 'flex gap-2 pt-2' },
          React.createElement('button', { type: 'button', onClick: () => setShowModal(false), className: 'flex-1 border py-2 rounded-lg text-sm' }, '취소'),
          React.createElement('button', { type: 'submit', className: 'flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-bold' }, '등록')
        )
      )
    )
  );
}
