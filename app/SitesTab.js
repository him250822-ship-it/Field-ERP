'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';
import { importAddressExcel } from './ExcelHelper';

export default function SitesTab({ sites, histories, onRefresh }) {
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('전체');
  const [selectedSiteName, setSelectedSiteName] = useState(null);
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

  async function deleteSite(e, siteName) {
    if (e) e.stopPropagation();
    if (!confirm('[' + siteName + '] 현장을 목록에서 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('sites').delete().eq('site_name', siteName);
    if (!error) {
      if (selectedSiteName === siteName) setSelectedSiteName(null);
      onRefresh();
    } else alert('삭제 오류: ' + error.message);
  }

  const selectedSite = sites.find(s => s.site_name === selectedSiteName);

  if (selectedSite) {
    const siteHistories = histories.filter(h => h.site_name === selectedSite.site_name);
    return React.createElement('div', { className: 'bg-white p-5 rounded-xl border shadow-sm space-y-4' },
      React.createElement('div', { className: 'flex justify-between items-center' },
        React.createElement('button', { type: 'button', onClick: () => setSelectedSiteName(null), className: 'text-sm text-blue-600 font-bold py-1' }, '← 현장 목록으로 돌아가기'),
        React.createElement('button', { type: 'button', onClick: e => deleteSite(e, selectedSite.site_name), className: 'text-xs bg-red-50 text-red-600 px-3 py-1.5 rounded-lg font-bold' }, '현장 삭제')
      ),
      React.createElement('div', { className: 'border-b pb-4 space-y-1.5' },
        React.createElement('div', { className: 'flex justify-between items-center' },
          React.createElement('h2', { className: 'text-lg font-bold text-slate-900' }, selectedSite.site_name),
          React.createElement('span', { className: 'text-xs px-2.5 py-1 rounded font-bold bg-blue-100 text-blue-800' }, selectedSite.service_type)
        ),
        React.createElement('p', { className: 'text-xs text-slate-600' }, '제품 모델: ' + (selectedSite.model || '미등록') + ' | 교체상황: ' + (selectedSite.replacement_status || '정상가동')),
        React.createElement('p', { className: 'text-xs text-slate-600' }, '주소: ' + (selectedSite.address || '주소 미등록'))
      ),
      React.createElement('h3', { className: 'font-bold text-sm text-slate-800' }, '이 현장의 누적 고장/출장 이력 (' + siteHistories.length + '건)'),
      siteHistories.length === 0
        ? React.createElement('p', { className: 'text-xs text-slate-400 py-4 text-center' }, '등록된 출장/고장 이력이 없습니다.')
        : React.createElement('div', { className: 'space-y-3' },
            siteHistories.map((h, idx) => React.createElement('div', { key: h.id || idx, className: 'p-3.5 bg-slate-50 rounded-lg border text-xs space-y-1.5' },
              React.createElement('div', { className: 'flex justify-between font-bold text-slate-800' },
                React.createElement('span', { className: 'text-blue-700' }, h.event_date + ' · ' + (h.category || '점검/출장')),
                React.createElement('span', null, '출장자: ' + (h.attendees || []).join(', '))
              ),
              h.replaced_parts && React.createElement('p', { className: 'text-amber-700 font-medium' }, '교체부품/비고: ' + h.replaced_parts),
              React.createElement('p', { className: 'whitespace-pre-line text-slate-700 leading-relaxed pt-1 border-t' }, h.action_detail || '상세 조치내용 없음')
            ))
          )
    );
  }

  return React.createElement('div', { className: 'space-y-3' },
    React.createElement('div', { className: 'flex flex-wrap gap-2' },
      React.createElement('input', { type: 'text', value: search, onChange: e => setSearch(e.target.value), placeholder: '현장명 또는 지역 검색...', className: 'flex-1 min-w-[140px] border rounded-lg px-3 py-2 text-sm bg-white' }),
      React.createElement('select', { value: serviceFilter, onChange: e => setServiceFilter(e.target.value), className: 'border rounded-lg px-2 py-2 text-sm bg-white' },
        React.createElement('option', { value: '전체' }, '전체'),
        React.createElement('option', { value: '무상' }, '무상'),
        React.createElement('option', { value: '유상' }, '유상')
      ),
      React.createElement('label', { className: 'bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-bold cursor-pointer flex items-center whitespace-nowrap' },
        '주소엑셀 반영',
        React.createElement('input', { type: 'file', accept: '.xlsx,.xls,.csv', onChange: e => e.target.files[0] && importAddressExcel(e.target.files[0], sites, onRefresh), className: 'hidden' })
      ),
      React.createElement('button', { type: 'button', onClick: () => setShowModal(true), className: 'bg-blue-600 text-white px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap' }, '+ 신규현장')
    ),
    React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-3' },
      filtered.map((s, idx) => {
        const count = histories.filter(h => h.site_name === s.site_name).length;
        return React.createElement('div', {
          key: s.id || idx,
          onClick: () => setSelectedSiteName(s.site_name),
          className: 'bg-white p-4 rounded-xl border shadow-sm hover:border-blue-500 cursor-pointer space-y-1.5'
        },
          React.createElement('div', { className: 'flex justify-between items-center gap-2' },
            React.createElement('span', { className: 'font-bold text-sm text-slate-900 truncate' }, s.site_name),
            React.createElement('div', { className: 'flex items-center gap-1.5 shrink-0' },
              React.createElement('span', { className: 'text-xs px-2 py-0.5 rounded font-semibold bg-slate-100 text-slate-800' }, s.service_type),
              React.createElement('button', { type: 'button', onClick: e => deleteSite(e, s.site_name), className: 'text-xs px-2 py-0.5 rounded bg-red-50 text-red-600 font-bold hover:bg-red-100' }, '삭제')
            )
          ),
          React.createElement('p', { className: 'text-xs text-slate-500' }, '모델: ' + (s.model || '-') + ' · 누적 이력 ' + count + '건'),
          React.createElement('p', { className: 'text-xs text-slate-400 truncate' }, s.address || '주소 미등록')
        );
      })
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
