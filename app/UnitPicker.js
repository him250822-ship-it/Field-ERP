'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';

export default function UnitPicker({ siteName, unitListText, selectedUnits, onChangeUnits, manualUnit, onChangeManual, onUnitSaved }) {
  const [newUnit, setNewUnit] = useState('');
  const [activeZone, setActiveZone] = useState('');
  const [expanded, setExpanded] = useState(false);

  const unitOptions = (unitListText || '')
    .split(',')
    .map(u => u.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }));

  // '1구역 2호기'처럼 구역이 포함된 항목이 있는지 자동 판별하여 구역(폴더) 그룹 생성
  const zoneGroups = {};
  let hasZones = false;
  unitOptions.forEach(u => {
    const m = u.match(/^(.+?구역)\s+(.+)$/);
    if (m) {
      hasZones = true;
      if (!zoneGroups[m[1]]) zoneGroups[m[1]] = [];
      zoneGroups[m[1]].push({ full: u, short: m[2] });
    } else {
      if (!zoneGroups['기타']) zoneGroups['기타'] = [];
      zoneGroups['기타'].push({ full: u, short: u });
    }
  });

  const zoneNames = Object.keys(zoneGroups).sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }));

  useEffect(() => {
    if (hasZones && zoneNames.length > 0 && !zoneGroups[activeZone]) {
      setActiveZone(zoneNames[0]);
    }
  }, [siteName, unitListText]);

  function toggleUnit(fullName) {
    onChangeUnits(selectedUnits.includes(fullName) ? selectedUnits.filter(x => x !== fullName) : [...selectedUnits, fullName]);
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

  async function handleDeleteUnit(e, targetUnit) {
    e.stopPropagation();
    if (!confirm('[' + targetUnit + '] 항목을 삭제하시겠습니까?')) return;
    const updatedList = unitOptions.filter(u => u !== targetUnit).join(', ');
    const { error } = await supabase.from('sites').update({ unit_list: updatedList }).eq('site_name', siteName);
    if (!error) {
      onChangeUnits(selectedUnits.filter(u => u !== targetUnit));
      if (onUnitSaved) onUnitSaved();
    } else alert('삭제 오류: ' + error.message);
  }

  const currentItems = hasZones ? (zoneGroups[activeZone] || []) : unitOptions.map(u => ({ full: u, short: u }));
  const visibleItems = (!hasZones && !expanded) ? currentItems.slice(0, 8) : currentItems;

  return React.createElement('div', { className: 'bg-blue-50/50 p-3 rounded-xl border border-blue-100 space-y-2.5' },
    React.createElement('p', { className: 'text-xs font-semibold text-blue-800' },
      '구역 / PCS 호기 선택 (' + selectedUnits.length + '개 선택됨)'
    ),
    hasZones && React.createElement('div', { className: 'grid grid-cols-3 sm:grid-cols-6 gap-1.5' },
      zoneNames.map(z => {
        const pickedInZone = (zoneGroups[z] || []).filter(item => selectedUnits.includes(item.full)).length;
        const isActive = activeZone === z;
        return React.createElement('button', {
          key: z, type: 'button', onClick: () => setActiveZone(z),
          className: 'py-1.5 px-2 rounded-lg text-xs font-extrabold border text-center transition-colors ' +
            (isActive ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-700 hover:bg-indigo-50')
        }, z + (pickedInZone > 0 ? ' (' + pickedInZone + ')' : ''));
      })
    ),
    visibleItems.length > 0 && React.createElement('div', { className: 'grid grid-cols-3 sm:grid-cols-4 gap-1.5 bg-white/70 p-2 rounded-xl border border-blue-100/80' },
      visibleItems.map(item => {
        const checked = selectedUnits.includes(item.full);
        return React.createElement('div', {
          key: item.full, onClick: () => toggleUnit(item.full),
          className: 'flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-bold border cursor-pointer select-none ' +
            (checked ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 hover:border-blue-400')
        },
          React.createElement('span', { className: 'truncate' }, (checked ? '☑ ' : '☐ ') + item.short),
          React.createElement('button', {
            type: 'button', onClick: e => handleDeleteUnit(e, item.full),
            className: 'ml-1 px-1 rounded text-[11px] font-extrabold ' + (checked ? 'text-blue-200 hover:text-white' : 'text-slate-400 hover:text-red-600')
          }, '×')
        );
      })
    ),
    !hasZones && currentItems.length > 8 && React.createElement('button', {
      type: 'button', onClick: () => setExpanded(!expanded),
      className: 'w-full text-center text-[11px] font-bold text-blue-700 py-1 bg-white rounded-lg border border-blue-100'
    }, expanded ? '▲ 호기 목록 접기' : '▼ 나머지 ' + (currentItems.length - 8) + '개 호기 더보기'),
    selectedUnits.length > 0 && React.createElement('p', { className: 'text-[11px] font-bold text-blue-700 bg-blue-100/70 px-2.5 py-1 rounded-lg' },
      '선택된 위치: ' + selectedUnits.join(', ')
    ),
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
