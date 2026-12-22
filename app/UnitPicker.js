'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';

export default function UnitPicker({ siteName, unitListText, selectedUnits, onChangeUnits, manualUnit, onChangeManual, onUnitSaved }) {
  const [newUnit, setNewUnit] = useState('');
  const unitOptions = (unitListText || '').split(',').map(u => u.trim()).filter(Boolean);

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
      if (onUnitSaved) onUnitSaved();
    } else alert('호기 추가 오류: ' + error.message);
  }

  return React.createElement('div', { className: 'bg-blue-50/50 p-3 rounded-xl border border-blue-100 space-y-2' },
    React.createElement('p', { className: 'text-xs font-semibold text-blue-800' }, '구역 / PCS 호기 선택 (' + selectedUnits.length + '개 선택됨)'),
    unitOptions.length > 0 && React.createElement('div', { className: 'flex flex-wrap gap-1.5' },
      unitOptions.map(u => React.createElement('button', {
        type: 'button', key: u, onClick: () => toggleUnit(u),
        className: 'px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1 ' +
          (selectedUnits.includes(u) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700')
      }, (selectedUnits.includes(u) ? '☑ ' : '☐ ') + u))
    ),
    React.createElement('div', { className: 'flex gap-1.5' },
      React.createElement('input', {
        type: 'text', value: newUnit, onChange: e => setNewUnit(e.target.value),
        placeholder: '이 현장의 고정 호기 추가 (예: 1호기, 1구역 2호기)',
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
