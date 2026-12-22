'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';
import PartsPicker from './PartsPicker';

export default function HistoryDetailModal({ item, options, onClose, onSaved, isAdmin }) {
  const [isEditing, setIsEditing] = useState(false);
  const partItems = (options || []).filter(o => o.option_type === 'part');

  // 기존 저장된 소모자재 텍스트에서 부품 리스트와 수동 입력 텍스트를 분리하는 함수
  function parseInitialParts(rawText) {
    if (!rawText) return { list: [], manual: '' };
    const regex = /([^,]+?)\s*\[(신품|탈거품)\]\s*(\d+)개/g;
    const list = [];
    let leftover = rawText;
    let match;

    while ((match = regex.exec(rawText)) !== null) {
      const name = match[1].trim();
      const partType = match[2];
      const qty = parseInt(match[3], 10) || 1;
      const found = partItems.find(p => p.option_value === name);
      // 수정 시에는 기존에 이 이력에서 썼던 수량만큼 더해줘야 정확한 가용 재고가 됨
      const baseNew = (found?.new_qty ?? 0) + (partType === '신품' ? qty : 0);
      const baseUsed = (found?.used_qty ?? 0) + (partType === '탈거품' ? qty : 0);
      list.push({
        id: found?.id || null, name, partType, qty,
        prevNew: baseNew, prevUsed: baseUsed, isRegistered: !!found
      });
      leftover = leftover.replace(match[0], '');
    }
    const manual = leftover.split(',').map(s => s.trim()).filter(Boolean).join(', ');
    return { list, manual };
  }

  const [pickedParts, setPickedParts] = useState([]);
  const [manualParts, setManualParts] = useState('');
  const [form, setForm] = useState({
    event_date: item.event_date || '',
    category: item.category || '',
    attendeesText: (item.attendees || []).join(', '),
    action_detail: item.action_detail || ''
  });

  function startEdit() {
    const parsed = parseInitialParts(item.replaced_parts || '');
    setPickedParts(parsed.list);
    setManualParts(parsed.manual);
    setIsEditing(true);
  }

  async function restoreStockFromText(partsText) {
    if (!partsText) return 0;
    const regex = /([^,]+?)\s*\[(신품|탈거품)\]\s*(\d+)개/g;
    let match, restoredCount = 0;
    while ((match = regex.exec(partsText)) !== null) {
      const partName = match[1].trim();
      const pType = match[2];
      const usedQty = parseInt(match[3], 10) || 0;
      const { data } = await supabase.from('master_options').select('*').eq('option_type', 'part').eq('option_value', partName).single();
      if (data && usedQty > 0) {
        const updateObj = pType === '신품' ? { new_qty: (data.new_qty || 0) + usedQty } : { used_qty: (data.used_qty || 0) + usedQty };
        await supabase.from('master_options').update(updateObj).eq('id', data.id);
        restoredCount++;
      }
    }
    return restoredCount;
  }

  async function handleUpdate(e) {
    e.preventDefault();
    const attArr = form.attendeesText.split(/[,/·\s]+/).map(s => s.trim()).filter(Boolean);
    const pickedText = pickedParts.map(p => p.name + ' [' + p.partType + '] ' + p.qty + '개').join(', ');
    const finalPartsText = [pickedText, manualParts.trim()].filter(Boolean).join(', ');

    // 1. 기존 이력에 묶여 있던 재고를 먼저 원상복구
    await restoreStockFromText(item.replaced_parts);

    // 2. 이력 내용 업데이트
    const { error } = await supabase.from('histories').update({
      event_date: form.event_date, category: form.category,
      attendees: attArr, headcount: attArr.length,
      replaced_parts: finalPartsText, action_detail: form.action_detail
    }).eq('id', item.id);

    if (!error) {
      // 3. 수정 후 최종 선택된 부품 수량만큼 최신 DB에서 재차감
      for (const p of pickedParts) {
        if (p.id && p.isRegistered) {
          const { data: latest } = await supabase.from('master_options').select('*').eq('id', p.id).single();
          if (latest) {
            const updateObj = p.partType === '신품'
              ? { new_qty: Math.max(0, (latest.new_qty || 0) - p.qty) }
              : { used_qty: Math.max(0, (latest.used_qty || 0) - p.qty) };
            await supabase.from('master_options').update(updateObj).eq('id', p.id);
          }
        }
      }
      alert('이력 및 부품 재고가 모두 수정되었습니다!');
      onSaved();
      onClose();
    } else alert('수정 오류: ' + error.message);
  }

  async function handleDelete() {
    if (!confirm('이 이력을 삭제하시겠습니까?\n(차감된 부품 재고도 원래 수량으로 자동 복구됩니다)')) return;
    const restored = await restoreStockFromText(item.replaced_parts);
    const { error } = await supabase.from('histories').delete().eq('id', item.id);
    if (!error) {
      alert(restored > 0 ? '이력이 삭제되고 부품 재고가 복구되었습니다!' : '이력이 삭제되었습니다.');
      onSaved();
      onClose();
    }
  }

  // 수정 모드일 때 보여줄 가용 재고 보정 리스트
  const adjustedPartItems = partItems.map(p => {
    const oldPicked = parseInitialParts(item.replaced_parts || '').list.filter(x => x.id === p.id);
    const addNew = oldPicked.filter(x => x.partType === '신품').reduce((s, x) => s + x.qty, 0);
    const addUsed = oldPicked.filter(x => x.partType === '탈거품').reduce((s, x) => s + x.qty, 0);
    return { ...p, new_qty: (p.new_qty || 0) + addNew, used_qty: (p.used_qty || 0) + addUsed };
  });

  return React.createElement('div', { className: 'fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50' },
    React.createElement('div', { className: 'bg-white rounded-xl p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-3' },
      React.createElement('div', { className: 'flex justify-between items-start border-b pb-3' },
        React.createElement('div', null,
          React.createElement('h3', { className: 'font-bold text-base text-blue-700' }, item.site_name),
          React.createElement('p', { className: 'text-xs text-slate-500' }, item.event_date + ' · 모델: ' + (item.model || '-'))
        ),
        React.createElement('button', { type: 'button', onClick: onClose, className: 'text-sm font-bold text-slate-500' }, '✕ 닫기')
      ),
      isEditing
        ? React.createElement('form', { onSubmit: handleUpdate, className: 'space-y-2.5 text-xs' },
            React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
              React.createElement('input', { type: 'date', value: form.event_date, onChange: e => setForm({ ...form, event_date: e.target.value }), className: 'border rounded p-2', required: true }),
              React.createElement('input', { type: 'text', placeholder: '서비스건/증상', value: form.category, onChange: e => setForm({ ...form, category: e.target.value }), className: 'border rounded p-2' })
            ),
            React.createElement('input', { type: 'text', placeholder: '출장자 (쉼표로 구분)', value: form.attendeesText, onChange: e => setForm({ ...form, attendeesText: e.target.value }), className: 'w-full border rounded p-2' }),
            React.createElement(PartsPicker, { partItems: adjustedPartItems, selectedList: pickedParts, onChangeList: setPickedParts, manualText: manualParts, onChangeManual: setManualParts }),
            React.createElement('textarea', { rows: 5, placeholder: '상세 조치내용', value: form.action_detail, onChange: e => setForm({ ...form, action_detail: e.target.value }), className: 'w-full border rounded p-2', required: true }),
            React.createElement('div', { className: 'flex gap-2 pt-1' },
              React.createElement('button', { type: 'button', onClick: () => setIsEditing(false), className: 'flex-1 border py-2 rounded-lg font-bold' }, '취소'),
              React.createElement('button', { type: 'submit', className: 'flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold' }, '수정 저장')
            )
          )
        : React.createElement('div', { className: 'space-y-3' },
            React.createElement('div', { className: 'text-xs space-y-1 bg-slate-50 p-3 rounded-lg' },
              React.createElement('p', null, '• 서비스건: ' + (item.category || '-')),
              React.createElement('p', null, '• 출장자 (' + (item.headcount || 0) + '명): ' + ((item.attendees || []).join(', ') || '-')),
              React.createElement('p', null, '• 소모자재: ' + (item.replaced_parts || '-'))
            ),
            React.createElement('div', { className: 'text-xs text-slate-800 whitespace-pre-line bg-white border rounded-lg p-3 leading-relaxed' }, item.action_detail || '내용 없음'),
            React.createElement('div', { className: 'flex gap-2 pt-1' },
              isAdmin && React.createElement('button', { type: 'button', onClick: handleDelete, className: 'px-3 py-2 rounded-lg text-xs font-bold bg-red-50 text-red-600' }, '삭제'),
              React.createElement('button', { type: 'button', onClick: startEdit, className: 'flex-1 bg-amber-500 text-white py-2 rounded-lg text-xs font-bold' }, '내용 수정하기'),
              React.createElement('button', { type: 'button', onClick: onClose, className: 'flex-1 bg-blue-600 text-white py-2 rounded-lg text-xs font-bold' }, '확인')
            )
          )
    )
  );
}
