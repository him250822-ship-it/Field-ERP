'use client';
import React, { useState } from 'react';

export default function SiteUnitFilter({ unitText, selectedUnit, onSelectUnit }) {
  const [selectedZone, setSelectedZone] = useState('');
  const [showPlainUnits, setShowPlainUnits] = useState(false);

  if (!unitText) return null;
  const units = unitText.split(',').map(u => u.trim()).filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }));
  if (units.length === 0) return null;

  const groups = {};
  let hasZone = false;
  units.forEach(u => {
    const m = u.match(/^(.+?구역)\s+(.+)$/);
    if (m) {
      hasZone = true;
      if (!groups[m[1]]) groups[m[1]] = [];
      groups[m[1]].push({ full: u, short: m[2] });
    } else {
      if (!groups['전체']) groups['전체'] = [];
      groups['전체'].push({ full: u, short: u });
    }
  });

  if (hasZone) {
    const zKeys = Object.keys(groups).sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }));
    return React.createElement('div', { className: 'space-y-2 pt-1' },
      React.createElement('div', { className: 'flex flex-wrap gap-1.5 items-center' },
        zKeys.map(z => {
          const isOpen = selectedZone === z;
          return React.createElement('button', {
            key: z, type: 'button',
            onClick: () => { setSelectedZone(isOpen ? '' : z); if (isOpen) onSelectUnit(''); },
            className: 'text-xs px-2.5 py-1 rounded-lg font-bold border transition-colors ' +
              (isOpen ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100')
          }, z + ' (' + groups[z].length + '대)');
        }),
        selectedUnit && React.createElement('button', {
          type: 'button', onClick: () => { setSelectedZone(''); onSelectUnit(''); },
          className: 'text-[11px] bg-slate-200 text-slate-700 px-2 py-1 rounded-lg font-bold'
        }, '✕ 전체이력 보기')
      ),
      selectedZone && groups[selectedZone] && React.createElement('div', {
        className: 'bg-slate-50 p-2.5 rounded-xl border border-blue-100 space-y-1.5'
      },
        React.createElement('p', { className: 'text-[11px] font-bold text-slate-500' }, selectedZone + ' 호기 선택 (누르면 해당 호기 이력만 표시)'),
        React.createElement('div', { className: 'grid grid-cols-4 sm:grid-cols-6 gap-1.5' },
          groups[selectedZone].map(item => {
            const active = selectedUnit === item.full;
            return React.createElement('button', {
              key: item.full, type: 'button',
              onClick: () => onSelectUnit(active ? '' : item.full),
              className: 'py-1.5 px-2 rounded-lg text-xs font-extrabold border text-center ' +
                (active ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-700 hover:border-indigo-400')
            }, item.short);
          })
        )
      )
    );
  }

  return React.createElement('div', { className: 'space-y-2 pt-1' },
    React.createElement('div', { className: 'flex flex-wrap gap-1.5 items-center' },
      React.createElement('button', {
        type: 'button', onClick: () => { setShowPlainUnits(!showPlainUnits); if (showPlainUnits) onSelectUnit(''); },
        className: 'text-xs bg-blue-50 text-blue-800 border border-blue-200 px-2.5 py-1 rounded-lg font-bold'
      }, '등록 호기: 총 ' + units.length + '대 ' + (showPlainUnits ? '▲ 접기' : '▼ 호기별 필터')),
      selectedUnit && React.createElement('button', {
        type: 'button', onClick: () => onSelectUnit(''),
        className: 'text-[11px] bg-slate-200 text-slate-700 px-2 py-1 rounded-lg font-bold'
      }, '✕ ' + selectedUnit + ' 해제')
    ),
    showPlainUnits && React.createElement('div', { className: 'grid grid-cols-4 sm:grid-cols-6 gap-1.5 bg-slate-50 p-2.5 rounded-xl border' },
      units.map(u => React.createElement('button', {
        key: u, type: 'button', onClick: () => onSelectUnit(selectedUnit === u ? '' : u),
        className: 'py-1.5 px-2 rounded-lg text-xs font-extrabold border ' +
          (selectedUnit === u ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700')
      }, u))
    )
  );
}
