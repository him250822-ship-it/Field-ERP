'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';

export default function UnitPicker({ siteName, unitListText, selectedUnits, onChangeUnits, manualUnit, onChangeManual, onUnitSaved }) {
  const [newUnit, setNewUnit] = useState('');
  const [filterText, setFilterText] = useState('');
  const [expanded, setExpanded] = useState(false);

  // 등록된 호기를 숫자/가나다 순으로 깔끔하게 자동 정렬
  const unitOptions = (unitListText || '')
    .split(',')
    .map(u => u.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }));

  const filteredUnits = unitOptions.filter(u => u.toLowerCase().includes(filterText.toLowerCase()));
  const visibleUnits = (expanded || filterText.trim() !== '') ? filteredUnits : filteredUnits.slice(0, 6);

  function toggleUnit(u) {
    onChangeUnits(selectedUnits.includes(u) ? selectedUnits.filter(x => x !== u) : [...selectedUnits, u]);
  }

  async function handleAddUnit() {
    const val = newUnit.trim();
    if (!val || !siteName) return;
    if (unitOptions.includes(val)) {
      if (!selectedUnits.includes(val)) onChangeUnits([...selectedUnits, val]);
      setNewUnit('');
      return;
    }
    const updatedList = [...unitOptions, val].join(', ');
    const { error } = await supabase.from('sites').update({ unit_list: updatedList }).eq('site_name', siteName);
    if (!error) {
      onChangeUnits([...selectedUnits, val]);
      setNewUnit('');
      setExpanded(true);
      if (onUnitSaved) onUnitSaved();
    } else alert('호기 추가 오류: ' + error.message);
  }

  async function handleDeleteUnit(e, targetUnit) {
    e.stopPropagation();
    if (!confirm('[' + targetUnit + '] 호기를 이 현장 목록에서 삭제하시겠습니까?')) return;
    const updatedList = unitOptions.filter(u => u !== targetUnit).join(', ');
    const { error } = await supabase.from('sites').update({ unit_list: updatedList }).eq('site_name', siteName);
    if (!error) {
      onChangeUnits(selectedUnits.filter(u => u !== targetUnit));
      if (onUnitSaved) onUnitSaved();
    } else alert('삭제 오류: ' + error.message);
  }

  return React.createElement('div', { className: 'bg-blue-50/50 p-3 rounded-xl border border-blue-100 space-y-2' },
    React.createElement('div', { className: 'flex justify-between items-center' },
      React.createElement('p', { className: 'text-xs font-semibold text-blue-800' },
        '구역 / PCS 호기 선택 (' + selectedUnits.length + '개 선택됨)'
      ),
      unitOptions.length > 6 && React.createElement('input', {
        type: 'text', value: filterText, onChange: e => setFilterText(e.target.value),
        placeholder: '호기 검색...', className: 'w-24 border rounded px-2 py-0.5 text-[11px] bg-white'
      })
    ),
    visibleUnits.length > 0 && React.createElement('div', { className: 'grid grid-cols-3 sm:grid-cols-4 gap-1.5' },
      visibleUnits.map(u => {
        const checked = selectedUnits.includes(u);
        return React.createElement('div', {
          key: u, onClick: () => toggleUnit(u),
          className: 'flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-bold border cursor-pointer select-none ' +
            (checked ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 hover:border-blue-400')
        },
          React.createElement('span', { className: 'truncate' }, (checked ? '☑ ' : '☐ ') + u),
          React.createElement('button', {
            type: 'button', onClick: e => handleDeleteUnit(e, u),
            className: 'ml-1 px-1 rounded text-[11px] font-extrabold ' + (checked ? 'text-blue-200 hover:text-white' : 'text-slate-400 hover:text-red-600')
          }, '×')
        );
      })
    ),
    filteredUnits.length > 6 && filterText.trim() === '' && React.createElement('button', {
      type: 'button', onClick: () => setExpanded(!expanded),
      className: 'w-full text-center text-[11px] font-bold text-blue-700 py-1 bg-white/80 rounded-lg border border-blue-100'
    }, expanded ? '▲ 호기 목록 접기' : '▼ 나머지 ' + (filteredUnits.length - 6) + '개 호기 더보기'),
    React.createElement('div', { className: 'flex gap-1.5' },
      React.createElement('input', {
        type: 'text', value: newUnit, onChange: e => setNewUnit(e.target.value),
        placeholder: '고정 호기 추가 (예: 1호기, 1구역 2호기)',
        className: 'border rounded-lg px-2.5 py-1.5 text-xs bg-white flex-1'
      }),
      React.createElement('button', {
        type: 'button', onClick: handleAddUnit,
        className: 'bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap'
      }, '+ 호기 등록')
    ),
    React.createElement('input', {
      type: 'text', value: manualUnit, onChange: e => onChangeManual(e.target.value),
      placeholder: '일회성 상세 위치 직접 입력 (예: 3번 스택 T상)',
      className: 'w-full border rounded-lg px-2.5 py-1.5 text-xs bg-white'
    })
  );
}
