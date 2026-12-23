'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';

const FOLDERS = ['일반정비', '정기검사', '유지보수', '기타'];

export default function CategoryPicker({ options, selectedCategories, onChangeCategories, onUpdated, isAdmin }) {
  const [activeFolder, setActiveFolder] = useState('일반정비');
  const [newItem, setNewItem] = useState('');

  const catRows = (options || []).filter(o => o.option_type === 'category').map(o => {
    const raw = o.option_value || '';
    const idx = raw.indexOf('::');
    if (idx !== -1 && FOLDERS.includes(raw.slice(0, idx))) {
      return { id: o.id, folder: raw.slice(0, idx), label: raw.slice(idx + 2), fullValue: raw };
    }
    return { id: o.id, folder: '기타', label: raw, fullValue: raw };
  });

  const currentItems = catRows.filter(item => item.folder === activeFolder);

  function toggleCategory(label) {
    if (selectedCategories.includes(label)) {
      onChangeCategories(selectedCategories.filter(c => c !== label));
    } else {
      onChangeCategories([...selectedCategories, label]);
    }
  }

  async function handleAdd() {
    const val = newItem.trim();
    if (!val) return;
    const storedVal = activeFolder + '::' + val;
    if (catRows.some(c => c.folder === activeFolder && c.label === val)) {
      if (!selectedCategories.includes(val)) onChangeCategories([...selectedCategories, val]);
      setNewItem('');
      return;
    }
    const { error } = await supabase.from('master_options').insert([{ option_type: 'category', option_value: storedVal }]);
    if (!error) {
      onChangeCategories([...selectedCategories, val]);
      setNewItem('');
      if (onUpdated) onUpdated();
    } else alert('추가 오류: ' + error.message);
  }

  async function handleEdit(e, item) {
    e.stopPropagation();
    if (!isAdmin) return alert('수정은 관리자 모드에서만 가능합니다.');
    const nextLabel = prompt('수정할 카테고리 이름을 입력하세요:', item.label);
    if (!nextLabel || !nextLabel.trim() || nextLabel.trim() === item.label) return;
    const trimmed = nextLabel.trim();
    const nextStored = item.folder + '::' + trimmed;
    const { error } = await supabase.from('master_options').update({ option_value: nextStored }).eq('id', item.id);
    if (!error) {
      if (selectedCategories.includes(item.label)) {
        onChangeCategories(selectedCategories.map(c => c === item.label ? trimmed : c));
      }
      if (onUpdated) onUpdated();
    } else alert('수정 오류: ' + error.message);
  }

  async function handleDelete(e, item) {
    e.stopPropagation();
    if (!isAdmin) return alert('삭제는 관리자 모드에서만 가능합니다.');
    if (!confirm('[' + item.label + '] 항목을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('master_options').delete().eq('id', item.id);
    if (!error) {
      onChangeCategories(selectedCategories.filter(c => c !== item.label));
      if (onUpdated) onUpdated();
    } else alert('삭제 오류: ' + error.message);
  }

  return React.createElement('div', { className: 'bg-indigo-50/40 p-3 rounded-xl border border-indigo-100 space-y-2.5' },
    React.createElement('div', { className: 'flex justify-between items-center gap-2' },
      React.createElement('p', { className: 'text-xs font-semibold text-slate-700 shrink-0' },
        '서비스건 / 고장 카테고리 (복수 선택 가능)',
        React.createElement('span', { className: 'text-red-500 font-bold ml-0.5' }, '*')
      ),
      selectedCategories.length > 0 && React.createElement('span', { className: 'text-[11px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full truncate' },
        selectedCategories.length + '개 선택: ' + selectedCategories.join(', ')
      )
    ),
    React.createElement('div', { className: 'grid grid-cols-4 gap-1.5' },
      FOLDERS.map(f => {
        const folderItems = catRows.filter(c => c.folder === f);
        const pickedCnt = folderItems.filter(c => selectedCategories.includes(c.label)).length;
        const active = activeFolder === f;
        return React.createElement('button', {
          key: f, type: 'button', onClick: () => setActiveFolder(f),
          className: 'py-1.5 px-2 rounded-lg text-xs font-extrabold border text-center transition-colors ' +
            (active ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-700 hover:bg-indigo-50')
        }, f + (pickedCnt > 0 ? ' [' + pickedCnt + ']' : ' (' + folderItems.length + ')'));
      })
    ),
    React.createElement('div', { className: 'flex flex-wrap gap-1.5 bg-white/80 p-2.5 rounded-xl border border-indigo-100/80 min-h-[44px]' },
      currentItems.length === 0
        ? React.createElement('p', { className: 'text-[11px] text-slate-400 py-1 px-1' }, '[' + activeFolder + '] 폴더에 등록된 항목이 없습니다. 아래에서 추가해 주세요.')
        : currentItems.map(item => {
            const checked = selectedCategories.includes(item.label);
            return React.createElement('div', {
              key: item.id, onClick: () => toggleCategory(item.label),
              className: 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer select-none ' +
                (checked ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 hover:border-indigo-400')
            },
              React.createElement('span', null, (checked ? '☑ ' : '☐ ') + item.label),
              isAdmin && React.createElement('button', {
                type: 'button', onClick: e => handleEdit(e, item), title: '수정',
                className: 'ml-1 px-1 text-[11px] ' + (checked ? 'text-indigo-200 hover:text-white' : 'text-slate-400 hover:text-blue-600')
              }, '✎'),
              isAdmin && React.createElement('button', {
                type: 'button', onClick: e => handleDelete(e, item), title: '삭제',
                className: 'px-1 text-[11px] font-extrabold ' + (checked ? 'text-indigo-200 hover:text-white' : 'text-slate-400 hover:text-red-600')
              }, '×')
            );
          })
    ),
    React.createElement('div', { className: 'flex gap-1.5' },
      React.createElement('input', {
        type: 'text', value: newItem, onChange: e => setNewItem(e.target.value),
        placeholder: '[' + activeFolder + '] 폴더에 새 항목 추가...',
        className: 'border rounded-lg px-3 py-1.5 text-xs bg-white flex-1'
      }),
      React.createElement('button', {
        type: 'button', onClick: handleAdd,
        className: 'bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap'
      }, '+ 추가')
    )
  );
}
