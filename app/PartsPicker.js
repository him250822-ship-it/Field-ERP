'use client';
import React, { useState } from 'react';

export default function PartsPicker({ partItems, selectedList, onChangeList, manualText, onChangeManual }) {
  const [search, setSearch] = useState('');
  const [selectedName, setSelectedName] = useState('');
  const [partType, setPartType] = useState('신품');
  const [qty, setQty] = useState(1);
  const [warnMsg, setWarnMsg] = useState('');

  const filtered = partItems.filter(p => p.option_value.toLowerCase().includes(search.toLowerCase()));
  const currentFound = partItems.find(p => p.option_value === (selectedName || search.trim()));
  const currentStock = currentFound ? (partType === '신품' ? (currentFound.new_qty ?? 0) : (currentFound.used_qty ?? 0)) : null;

  function handleSearch(text) {
    setSearch(text);
    setWarnMsg('');
    const matches = partItems.filter(p => p.option_value.toLowerCase().includes(text.toLowerCase()));
    if (text.trim() !== '' && matches.length === 1) setSelectedName(matches[0].option_value);
  }

  function handleAdd() {
    setWarnMsg('');
    const target = selectedName || search.trim();
    if (!target) return alert('부품명을 선택하거나 입력하세요.');
    const found = partItems.find(p => p.option_value === target);

    if (found) {
      const avail = partType === '신품' ? (found.new_qty ?? 0) : (found.used_qty ?? 0);
      const alreadyPicked = selectedList
        .filter(i => i.id === found.id && i.partType === partType)
        .reduce((sum, i) => sum + i.qty, 0);

      if (avail <= 0 || (avail - alreadyPicked) < qty) {
        const msg = '⚠️ [' + target + '] ' + partType + ' 재고가 부족하여 등록이 불가능합니다. (남은 재고: ' + Math.max(0, avail - alreadyPicked) + '개)';
        setWarnMsg(msg);
        return alert(msg);
      }
    }

    const nextList = [...selectedList, {
      id: found?.id || null, name: target, partType, qty,
      prevNew: found?.new_qty ?? 0, prevUsed: found?.used_qty ?? 0, isRegistered: !!found
    }];
    onChangeList(nextList);
    setSearch(''); setSelectedName(''); setQty(1);
  }

  return React.createElement('div', { className: 'bg-slate-50 p-3 rounded-xl border space-y-2' },
    React.createElement('p', { className: 'text-xs font-semibold text-slate-600' }, '교체 부품 / 소모자재 선택 (신품·탈거품 자동 차감)'),
    React.createElement('input', {
      type: 'text', value: search, onChange: e => handleSearch(e.target.value),
      placeholder: '🔍 품명 또는 모델명 검색...', className: 'w-full border rounded-lg px-2.5 py-1.5 text-xs bg-white'
    }),
    React.createElement('select', {
      value: selectedName, onChange: e => { setSelectedName(e.target.value); setWarnMsg(''); },
      className: 'w-full border rounded-lg px-2 py-1.5 text-xs bg-white'
    },
      React.createElement('option', { value: '' }, '-- 부품 선택 (' + filtered.length + '종) --'),
      filtered.map(p => {
        const n = p.new_qty ?? 0;
        const u = p.used_qty ?? 0;
        return React.createElement('option', { key: p.id, value: p.option_value },
          p.option_value + ' [총 ' + (n + u) + '개 | 신품:' + n + ', 탈거:' + u + ']'
        );
      })
    ),
    React.createElement('div', { className: 'flex items-center gap-1.5' },
      React.createElement('button', {
        type: 'button', onClick: () => { setPartType('신품'); setWarnMsg(''); },
        className: 'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (partType === '신품' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600')
      }, '신품'),
      React.createElement('button', {
        type: 'button', onClick: () => { setPartType('탈거품'); setWarnMsg(''); },
        className: 'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (partType === '탈거품' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600')
      }, '탈거품'),
      React.createElement('input', {
        type: 'number', min: 1, value: qty, onChange: e => { setQty(Number(e.target.value) || 1); setWarnMsg(''); },
        className: 'w-14 border rounded-lg px-2 py-1.5 text-xs text-center bg-white'
      }),
      React.createElement('button', {
        type: 'button', onClick: handleAdd,
        className: 'flex-1 bg-amber-600 text-white py-1.5 rounded-lg text-xs font-bold'
      }, '+ 부품 담기')
    ),
    (warnMsg || (currentStock !== null && currentStock <= 0)) && React.createElement('p', {
      className: 'text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-lg'
    }, warnMsg || ('⚠️ 선택한 부품의 ' + partType + ' 재고가 0개여서 등록이 불가능합니다.')),
    selectedList.length > 0 && React.createElement('div', { className: 'flex flex-wrap gap-1.5 pt-1' },
      selectedList.map((item, idx) => {
        const remain = item.partType === '신품' ? Math.max(0, item.prevNew - item.qty) : Math.max(0, item.prevUsed - item.qty);
        return React.createElement('span', {
          key: idx, className: 'inline-flex items-center gap-1 bg-amber-100 text-amber-900 px-2.5 py-1 rounded-lg text-xs font-semibold'
        },
          item.name + ' [' + item.partType + '] ' + item.qty + '개' + (item.isRegistered ? ' (잔여 ' + remain + '개)' : ''),
          React.createElement('button', { type: 'button', onClick: () => onChangeList(selectedList.filter((_, i) => i !== idx)), className: 'text-red-600 font-bold ml-1' }, '✕')
        );
      })
    ),
    React.createElement('div', { className: 'pt-1 space-y-1' },
      React.createElement('p', { className: 'text-[11px] font-bold text-red-600' },
        '※ 목록에 없는 자재 수동 입력 시, 대략적인 모델명이나 규격을 가능하면 상세히 기입해주세요!'
      ),
      React.createElement('input', {
        type: 'text', value: manualText, onChange: e => onChangeManual(e.target.value),
        placeholder: '기타 수동 입력 (예: 쿨링팬 120mm 24V 2개)',
        className: 'w-full border border-red-200 bg-red-50/30 rounded-lg p-2 text-xs focus:border-red-400'
      })
    )
  );
}
