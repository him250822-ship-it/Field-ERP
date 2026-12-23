'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';
import PartsPicker from './PartsPicker';
import UnitPicker from './UnitPicker';
import { parseInitialParts, restoreStockFromText } from './StockHelper';

export default function HistoryDetailModal({ item, sites, options, onClose, onSaved, isAdmin }) {
  const [isEditing, setIsEditing] = useState(false);
  const partItems = (options || []).filter(o => o.option_type === 'part');
  const currentSiteObj = (sites || []).find(s => s.site_name === item.site_name);
  const registeredUnits = (currentSiteObj?.unit_list || '').split(',').map(u => u.trim()).filter(Boolean);

  const [selectedUnits, setSelectedUnits] = useState([]);
  const [manualUnit, setManualUnit] = useState('');
  const [pickedParts, setPickedParts] = useState([]);
  const [manualParts, setManualParts] = useState('');
  const [form, setForm] = useState({
    event_date: item.event_date || '', category: item.category || '',
    attendeesText: (item.attendees || []).join(', '), action_detail: item.action_detail || ''
  });

  function startEdit() {
    const parsed = parseInitialParts(item.replaced_parts || '', partItems);
    setPickedParts(parsed.list);
    setManualParts(parsed.manual);
    const existingUnits = (item.unit_name || '').split(',').map(u => u.trim()).filter(Boolean);
    setSelectedUnits(existingUnits.filter(u => registeredUnits.includes(u)));
    setManualUnit(existingUnits.filter(u => !registeredUnits.includes(u)).join(', '));
    setIsEditing(true);
  }

  async function handleUpdate(e) {
    e.preventDefault();
    const attArr = form.attendeesText.split(/[,/·\s]+/).map(s => s.trim()).filter(Boolean);
    const finalUnitText = [...selectedUnits, manualUnit.trim()].filter(Boolean).join(', ');
    const pickedText = pickedParts.map(p => p.name + ' [' + p.partType + '] ' + p.qty + '개').join(', ');
    const finalPartsText = [pickedText, manualParts.trim()].filter(Boolean).join(', ');

    await restoreStockFromText(item.replaced_parts, partItems);

    const { error } = await supabase.from('histories').update({
      event_date: form.event_date, category: form.category, unit_name: finalUnitText,
      attendees: attArr, headcount: attArr.length, replaced_parts: finalPartsText, action_detail: form.action_detail
    }).eq('id', item.id);

    if (!error) {
      for (const p of pickedParts) {
        if (p.id && p.isRegistered) {
          const { data: latest } = await supabase.from('master_options').select('*').eq('id', p.id).single();
          if (latest) {
            const updateObj = p.partType === '신품' ? { new_qty: Math.max(0, (latest.new_qty || 0) - p.qty) } : { used_qty: Math.max(0, (latest.used_qty || 0) - p.qty) };
            await supabase.from('master_options').update(updateObj).eq('id', p.id);
          }
        }
      }
      alert('이력, 호기 및 부품 재고가 모두 수정되었습니다!');
      onSaved(); onClose();
    } else alert('수정 오류: ' + error.message);
  }

  async function handleDelete() {
    if (!confirm('이 이력을 삭제하시겠습니까?\n(차감된 부품 재고도 원래 수량으로 자동 복구됩니다)')) return;
    const restored = await restoreStockFromText(item.replaced_parts, partItems);
    const { error } = await supabase.from('histories').delete().eq('id', item.id);
    if (!error) {
      alert(restored > 0 ? '이력이 삭제되고 부품 재고(' + restored + '종)가 원래 수량으로 복구되었습니다!' : '이력이 삭제되었습니다.');
      onSaved(); onClose();
    }
  }

  const adjustedPartItems = partItems.map(p => {
    const oldPicked = parseInitialParts(item.replaced_parts || '', partItems).list.filter(x => x.id === p.id);
    const addNew = oldPicked.filter(x => x.partType === '신품').reduce((s, x) => s + x.qty, 0);
    const addUsed = oldPicked.filter(x => x.partType === '탈거품').reduce((s, x) => s + x.qty, 0);
    return { ...p, new_qty: (p.new_qty || 0) + addNew, used_qty: (p.used_qty || 0) + addUsed };
  });

  return React.createElement('div', { className: 'fixed inset-0 bg-black/60 flex items-center justify-center p-3 sm:p-6 z-50' },
    React.createElement('div', { className: 'bg-white rounded-2xl p-6 sm:p-7 w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl space-y-4' },
      React.createElement('div', { className: 'flex justify-between items-start border-b pb-3.5' },
        React.createElement('div', { className: 'space-y-1' },
          React.createElement('h3', { className: 'font-extrabold text-lg sm:text-xl text-blue-700' }, item.site_name),
          React.createElement('p', { className: 'text-sm text-slate-500 font-medium' }, item.event_date + ' · 모델: ' + (item.model || '-'))
        ),
        React.createElement('button', { type: 'button', onClick: onClose, className: 'text-base font-bold text-slate-500 hover:text-slate-800 px-2 py-1' }, '✕ 닫기')
      ),
      isEditing
        ? React.createElement('form', { onSubmit: handleUpdate, className: 'space-y-3 text-sm' },
            React.createElement('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' },
              React.createElement('input', { type: 'date', value: form.event_date, onChange: e => setForm({ ...form, event_date: e.target.value }), className: 'border rounded-lg p-2.5 text-sm', required: true }),
              React.createElement('input', { type: 'text', placeholder: '서비스건/증상', value: form.category, onChange: e => setForm({ ...form, category: e.target.value }), className: 'border rounded-lg p-2.5 text-sm' })
            ),
            React.createElement(UnitPicker, { siteName: item.site_name, unitListText: currentSiteObj?.unit_list, selectedUnits, onChangeUnits: setSelectedUnits, manualUnit, onChangeManual: setManualUnit, onUnitSaved: onSaved, isAdmin }),
            React.createElement('input', { type: 'text', placeholder: '출장자 (쉼표로 구분)', value: form.attendeesText, onChange: e => setForm({ ...form, attendeesText: e.target.value }), className: 'w-full border rounded-lg p-2.5 text-sm' }),
            React.createElement(PartsPicker, { partItems: adjustedPartItems, selectedList: pickedParts, onChangeList: setPickedParts, manualText: manualParts, onChangeManual: setManualParts }),
            React.createElement('textarea', { rows: 7, placeholder: '상세 조치내용', value: form.action_detail, onChange: e => setForm({ ...form, action_detail: e.target.value }), className: 'w-full border rounded-lg p-3 text-base leading-relaxed', required: true }),
            React.createElement('div', { className: 'flex gap-2.5 pt-2' },
              React.createElement('button', { type: 'button', onClick: () => setIsEditing(false), className: 'flex-1 border py-2.5 rounded-xl text-sm font-bold' }, '취소'),
              React.createElement('button', { type: 'submit', className: 'flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-bold' }, '수정 저장')
            )
          )
        : React.createElement('div', { className: 'space-y-4' },
            React.createElement('div', { className: 'text-sm space-y-1.5 bg-slate-50 p-4 rounded-xl border' },
              React.createElement('p', null, React.createElement('span', { className: 'font-bold text-slate-700' }, '• 구역/호기: '), item.unit_name || '-'),
              React.createElement('p', null, React.createElement('span', { className: 'font-bold text-slate-700' }, '• 서비스건: '), item.category || '-'),
              React.createElement('p', null, React.createElement('span', { className: 'font-bold text-slate-700' }, '• 출장자 (' + (item.headcount || 0) + '명): '), (item.attendees || []).join(', ') || '-'),
              React.createElement('p', { className: 'text-amber-800 font-semibold' }, React.createElement('span', { className: 'font-bold text-slate-700' }, '• 소모자재: '), item.replaced_parts || '-')
            ),
            React.createElement('div', { className: 'space-y-1.5' },
              React.createElement('p', { className: 'text-xs font-bold text-slate-500 px-1' }, '상세 조치내용'),
              React.createElement('div', { className: 'text-base text-slate-900 whitespace-pre-line bg-white border rounded-xl p-4 sm:p-5 leading-7 min-h-[160px]' }, item.action_detail || '내용 없음')
            ),
            React.createElement('div', { className: 'flex gap-2.5 pt-2' },
              isAdmin && React.createElement('button', { type: 'button', onClick: handleDelete, className: 'px-4 py-2.5 rounded-xl text-sm font-bold bg-red-50 text-red-600' }, '삭제'),
              React.createElement('button', { type: 'button', onClick: startEdit, className: 'flex-1 bg-amber-500 text-white py-2.5 rounded-xl text-sm font-bold' }, '내용 수정하기'),
              React.createElement('button', { type: 'button', onClick: onClose, className: 'flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-bold' }, '확인')
            )
          )
    )
  );
}
