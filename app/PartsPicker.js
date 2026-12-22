'use client';
import React, { useState } from 'react';

export default function PartsPicker({ partOptions, value, onChange }) {
  const [search, setSearch] = useState('');
  const [selectedPart, setSelectedPart] = useState('');
  const [qty, setQty] = useState(1);

  const filtered = partOptions.filter(p => p.toLowerCase().includes(search.toLowerCase()));

  function handleSearch(text) {
    setSearch(text);
    const matches = partOptions.filter(p => p.toLowerCase().includes(text.toLowerCase()));
    if (text.trim() !== '' && matches.length === 1) {
      setSelectedPart(matches[0]);
    }
  }

  function addPartItem() {
    const target = selectedPart || search.trim();
    if (!target) return alert('부품명을 선택하거나 입력하세요.');
    const entry = target + ' ' + qty + '개';
    const nextVal = value ? value + ', ' + entry : entry;
    onChange(nextVal);
    setSearch('');
    setSelectedPart('');
    setQty(1);
  }

  return React.createElement('div', { className: 'bg-slate-50 p-3 rounded-xl border space-y-2' },
    React.createElement('p', { className: 'text-xs font-semibold text-slate-600' }, '교체 부품 / 소모자재 선택 (' + partOptions.length + '종 등록됨)'),
    partOptions.length > 0 && React.createElement('div', { className: 'space-y-1.5' },
      React.createElement('input', {
        type: 'text', value: search, onChange: e => handleSearch(e.target.value),
        placeholder: '🔍 품명 또는 모델명 검색...',
        className: 'w-full border rounded-lg px-2.5 py-1.5 text-xs bg-white'
      }),
      React.createElement('div', { className: 'flex gap-1.5' },
        React.createElement('select', {
          value: selectedPart, onChange: e => setSelectedPart(e.target.value),
          className: 'flex-1 border rounded-lg px-2 py-1.5 text-xs bg-white min-w-0'
        },
          React.createElement('option', { value: '' }, '-- 검색된 품명/모델 선택 (' + filtered.length + '개) --'),
          filtered.map((p, i) => React.createElement('option', { key: i, value: p }, p))
        ),
        React.createElement('input', {
          type: 'number', min: 1, value: qty, onChange: e => setQty(Number(e.target.value) || 1),
          className: 'w-14 border rounded-lg px-2 py-1.5 text-xs text-center bg-white'
        }),
        React.createElement('button', {
          type: 'button', onClick: addPartItem,
          className: 'bg-amber-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap'
        }, '+ 담기')
      )
    ),
    React.createElement('input', {
      type: 'text', value: value, onChange: e => onChange(e.target.value),
      placeholder: '선택된 부품이 자동 입력됩니다 (직접 수정/입력도 가능)',
      className: 'w-full border rounded-lg p-2.5 text-sm bg-white'
    })
  );
}
