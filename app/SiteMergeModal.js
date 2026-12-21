'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';

export default function SiteMergeModal({ sites, onClose, onMerged }) {
  const [targetName, setTargetName] = useState('');
  const [selectedSources, setSelectedSources] = useState([]);
  const [search, setSearch] = useState('');

  function toggleSource(name) {
    if (name === targetName) return;
    setSelectedSources(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]);
  }

  async function handleMerge(e) {
    e.preventDefault();
    if (!targetName) return alert('기준이 될 대표 현장을 선택하세요.');
    if (selectedSources.length === 0) return alert('합쳐서 없앨 중복 현장을 1개 이상 선택하세요.');
    if (!confirm('선택한 ' + selectedSources.length + '개 현장의 모든 이력을 [' + targetName + '] 현장으로 합치고 중복 목록을 삭제할까요?')) return;

    const targetSite = sites.find(s => s.site_name === targetName);
    for (const srcName of selectedSources) {
      await supabase.from('histories').update({
        site_name: targetName,
        model: targetSite?.model || '',
        address: targetSite?.address || ''
      }).eq('site_name', srcName);
      await supabase.from('sites').delete().eq('site_name', srcName);
    }

    alert('통합 완료! 모든 이력이 [' + targetName + '] 현장으로 하나로 합쳐졌습니다.');
    onMerged();
    onClose();
  }

  const filtered = sites.filter(s => s.site_name.toLowerCase().includes(search.toLowerCase()));

  return React.createElement('div', { className: 'fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50' },
    React.createElement('form', { onSubmit: handleMerge, className: 'bg-white rounded-xl p-5 w-full max-w-md max-h-[85vh] overflow-y-auto space-y-3' },
      React.createElement('div', { className: 'flex justify-between items-center border-b pb-2' },
        React.createElement('h3', { className: 'font-bold text-base' }, '중복 현장 하나로 통합하기'),
        React.createElement('button', { type: 'button', onClick: onClose, className: 'text-sm font-bold text-slate-500' }, '✕')
      ),
      React.createElement('div', null,
        React.createElement('p', { className: 'text-xs font-bold text-blue-700 mb-1' }, '1. 남길 기준(대표) 현장 선택'),
        React.createElement('select', { value: targetName, onChange: e => { setTargetName(e.target.value); setSelectedSources(prev => prev.filter(n => n !== e.target.value)); }, className: 'w-full border rounded-lg p-2 text-sm bg-white', required: true },
          React.createElement('option', { value: '' }, '-- 기준 현장을 선택하세요 --'),
          sites.map(s => React.createElement('option', { key: s.site_name, value: s.site_name }, s.site_name))
        )
      ),
      React.createElement('div', { className: 'space-y-1.5' },
        React.createElement('p', { className: 'text-xs font-bold text-red-600' }, '2. 이력을 옮기고 삭제할 중복 현장 체크 (' + selectedSources.length + '개 선택)'),
        React.createElement('input', { type: 'text', value: search, onChange: e => setSearch(e.target.value), placeholder: '중복 현장 검색...', className: 'w-full border rounded p-1.5 text-xs' }),
        React.createElement('div', { className: 'max-h-48 overflow-y-auto border rounded-lg p-2 space-y-1 bg-slate-50' },
          filtered.filter(s => s.site_name !== targetName).map(s => React.createElement('label', { key: s.site_name, className: 'flex items-center gap-2 text-xs p-1.5 bg-white rounded border cursor-pointer' },
            React.createElement('input', { type: 'checkbox', checked: selectedSources.includes(s.site_name), onChange: () => toggleSource(s.site_name) }),
            React.createElement('span', { className: 'truncate' }, s.site_name)
          ))
        )
      ),
      React.createElement('div', { className: 'flex gap-2 pt-2' },
        React.createElement('button', { type: 'button', onClick: onClose, className: 'flex-1 border py-2 rounded-lg text-sm' }, '취소'),
        React.createElement('button', { type: 'submit', className: 'flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-bold' }, '현장 통합 실행')
      )
    )
  );
}
