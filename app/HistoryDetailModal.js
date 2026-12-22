'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';

export default function HistoryDetailModal({ item, onClose, onSaved, isAdmin }) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    event_date: item.event_date || '',
    category: item.category || '',
    attendeesText: (item.attendees || []).join(', '),
    replaced_parts: item.replaced_parts || '',
    action_detail: item.action_detail || ''
  });

  async function handleUpdate(e) {
    e.preventDefault();
    const attArr = form.attendeesText.split(/[,/·\s]+/).map(s => s.trim()).filter(Boolean);
    const { error } = await supabase.from('histories').update({
      event_date: form.event_date, category: form.category,
      attendees: attArr, headcount: attArr.length,
      replaced_parts: form.replaced_parts, action_detail: form.action_detail
    }).eq('id', item.id);
    if (!error) { alert('이력이 수정되었습니다!'); onSaved(); onClose(); }
    else alert('수정 오류: ' + error.message);
  }

  // 이력 삭제 시 기록된 [신품/탈거품] 수량을 찾아 원래 재고로 되돌리는 함수
  async function restoreStockFromText(partsText) {
    if (!partsText) return 0;
    const regex = /([^,]+?)\s*\[(신품|탈거품)\]\s*(\d+)개/g;
    let match;
    let restoredCount = 0;

    while ((match = regex.exec(partsText)) !== null) {
      const partName = match[1].trim();
      const pType = match[2];
      const usedQty = parseInt(match[3], 10) || 0;

      const { data } = await supabase.from('master_options')
        .select('*')
        .eq('option_type', 'part')
        .eq('option_value', partName)
        .single();

      if (data && usedQty > 0) {
        const updateObj = pType === '신품'
          ? { new_qty: (data.new_qty || 0) + usedQty }
          : { used_qty: (data.used_qty || 0) + usedQty };
        await supabase.from('master_options').update(updateObj).eq('id', data.id);
        restoredCount++;
      }
    }
    return restoredCount;
  }

  async function handleDelete() {
    if (!confirm('이 이력을 삭제하시겠습니까?\n(차감된 부품 재고도 원래 수량으로 자동 복구됩니다)')) return;
    const restored = await restoreStockFromText(item.replaced_parts);
    const { error } = await supabase.from('histories').delete().eq('id', item.id);
    if (!error) {
      alert(restored > 0 ? '이력이 삭제되고 부품 재고가 원래 수량으로 복구되었습니다!' : '이력이 삭제되었습니다.');
      onSaved();
      onClose();
    }
  }

  return React.createElement('div', { className: 'fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50' },
    React.createElement('div', { className: 'bg-white rounded-xl p-5 w-full max-w-lg max-h-[85vh] overflow-y-auto space-y-3' },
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
            React.createElement('input', { type: 'text', placeholder: '소모자재 / 교체부품', value: form.replaced_parts, onChange: e => setForm({ ...form, replaced_parts: e.target.value }), className: 'w-full border rounded p-2' }),
            React.createElement('textarea', { rows: 6, placeholder: '상세 조치내용', value: form.action_detail, onChange: e => setForm({ ...form, action_detail: e.target.value }), className: 'w-full border rounded p-2', required: true }),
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
              React.createElement('button', { type: 'button', onClick: () => setIsEditing(true), className: 'flex-1 bg-amber-500 text-white py-2 rounded-lg text-xs font-bold' }, '내용 수정하기'),
              React.createElement('button', { type: 'button', onClick: onClose, className: 'flex-1 bg-blue-600 text-white py-2 rounded-lg text-xs font-bold' }, '확인')
            )
          )
    )
  );
}
