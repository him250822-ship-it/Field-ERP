'use client';
import React from 'react';

export default function UnitPicker({ unitListText, selectedUnits, onChangeUnits, manualUnit, onChangeManual }) {
  const unitOptions = (unitListText || '').split(',').map(u => u.trim()).filter(Boolean);

  function toggleUnit(u) {
    onChangeUnits(selectedUnits.includes(u) ? selectedUnits.filter(x => x !== u) : [...selectedUnits, u]);
  }

  return React.createElement('div', { className: 'bg-blue-50/50 p-3 rounded-xl border border-blue-100 space-y-2' },
    React.createElement('p', { className: 'text-xs font-semibold text-blue-800' }, '구역 / PCS 호기 선택 (해당 시 다중 선택 가능)'),
    unitOptions.length > 0 && React.createElement('div', { className: 'flex flex-wrap gap-1.5' },
      unitOptions.map(u => React.createElement('button', {
        type: 'button', key: u, onClick: () => toggleUnit(u),
        className: 'px-2.5 py-1 rounded-lg text-xs font-bold border ' + (selectedUnits.includes(u) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700')
      }, u))
    ),
    React.createElement('input', {
      type: 'text', value: manualUnit, onChange: e => onChangeManual(e.target.value),
      placeholder: unitOptions.length > 0 ? '추가 호기 직접 입력 (예: 4호기 2번 스택)' : '호기/구역 직접 입력 (현장목록에서 호기를 미리 등록해 두면 버튼으로 나타납니다)',
      className: 'w-full border rounded-lg px-2.5 py-1.5 text-xs bg-white'
    })
  );
}
