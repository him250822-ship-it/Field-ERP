'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';
import PartsPicker from './PartsPicker';
import UnitPicker from './UnitPicker';

export default function HistoryDetailModal({ item, sites, options, onClose, onSaved, isAdmin }) {
  const [isEditing, setIsEditing] = useState(false);
  const partItems = (options || []).filter(o => o.option_type === 'part');
  const currentSiteObj = (sites || []).find(s => s.site_name === item.site_name);
  const registeredUnits = (currentSiteObj?.unit_list || '').split(',').map(u => u.trim()).filter(Boolean);

  function extractPartTokens(rawText) {
    if (!rawText) return [];
    const tokens = [];
    const regex = /([^,]+?)\s*\[(신품|탈거품)\]\s*(\d+)\s*개/g;
    let m;
    while ((m = regex.exec(rawText)) !== null) {
      tokens.push({ raw: m[0].trim(), name: m[1].trim(), partType: m[2], qty: parseInt(m[3], 10) || 1 });
    }
    return tokens;
  }

  function parseInitialParts(rawText) {
    if (!rawText) return { list: [], manual: '' };
    const tokens = extractPartTokens(rawText);
    const list = [];
    let leftover = rawText;
    for (const tk of tokens) {
      const found = partItems.find(p => p.option_value.trim() === tk.name);
      const baseNew = (found?.new_qty ?? 0) + (tk.partType === '신품' ? tk.qty : 0);
      const baseUsed = (found?.used_qty ?? 0) + (tk.partType === '탈거품' ? tk.qty : 0);
      list.push({ id: found?.id || null, name: tk.name, partType: tk.partType, qty: tk.qty, prevNew: baseNew, prevUsed: baseUsed, isRegistered: !!found });
      leftover = leftover.replace(tk.raw, '');
    }
    return { list, manual: leftover.split(',').map(s => s.trim()).filter(Boolean).join(', ') };
  }

  const [selectedUnits, setSelectedUnits] = useState([]);
  const [manualUnit, setManualUnit] = useState('');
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

    // 기존 저장된 호기 텍스트를 체크 버튼과 수동 입력으로 자동 분리
    const existingUnits = (item.unit_name || '').split(',').map(u => u.trim()).filter(Boolean);
    setSelectedUnits(existingUnits.filter(u => registeredUnits.includes(u)));
    setManualUnit(existingUnits.filter(u => !registeredUnits.includes(u)).join(', '));
    setIsEditing(true);
  }

  async function restoreStockFromText(partsText) {
    const tokens = extractPartTokens(partsText);
    let restoredCount = 0;
    for (const tk of tokens) {
      let targetPart = partItems.find(p => p.option_value.trim() === tk.name);
      if (!targetPart) {
        const { data } = await supabase.from('master_options').select('*').eq('option_type', 'part').eq('option_value', tk.name).maybeSingle();
        targetPart = data;
      }
      if (targetPart && tk.qty > 0) {
        const { data: latest } = await supabase.from('master_options').select('*').eq('id', targetPart.id).single();
        if (latest) {
          const updateObj = tk.partType === '신품' ? { new_qty: (latest.new_qty || 0) + tk.qty } : { used_qty: (latest.used_qty || 0) + tk.qty };
          await supabase.from('master_options').update(updateObj).eq('id', latest.id);
          restoredCount++;
        }
      }
    }
    return restoredCount;
  }

  async function handleUpdate(e) {
    e.preventDefault();
    const attArr = form.attendeesText.split(/[,/·\s]+/).map(s => s.trim()).filter(Boolean);
    const finalUnitText = [...selectedUnits, manualUnit.trim()].filter(Boolean).join(', ');
    const pickedText = pickedParts.map(p => p.name + ' [' + p.partType + '] ' + p.qty + '개').join(', ');
    const finalPartsText = [pickedText, manualParts.trim()].filter(Boolean).join(', ');

    await restoreStockFromText(item.replaced_parts);

    const { error } = await supabase.from('histories').update({
      event_date: form.event_date, category: form.category, unit_name: finalUnitText,
      attendees: attArr, headcount: attArr.length,
      replaced_parts: finalPartsText, action_detail: form.action_detail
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
      onSaved();
      onClose();
    } else alert('수정 오류: ' + error.message);
  }

  async function handleDelete() {
    if (!confirm('이 이력을 삭제하시겠습니까?\n(차감된 부품 재고도 원래 수량으로 자동 복구됩니다)')) return;
    const restored = await restoreStockFromText(item.replaced_parts);
    const { error } = await supabase.from('histories').delete().eq('id', item.id);
    if (!error) {
      alert(restored > 0 ? '이력이 삭제되고 부품 재고(' + restored + '종)가 원래 수량으로 복구되었습니다!' : '이력이 삭제되었습니다.');
      onSaved();
      onClose();
    }
  }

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
            React.createElement(UnitPicker, {
              siteName: item.site_name, unitListText: currentSiteObj?.unit_list,
              selectedUnits, onChangeUnits: setSelectedUnits, manualUnit, onChangeManual: setManualUnit,
              onUnitSaved: onSaved, isAdmin
            }),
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
              React.createElement('p', null, '• 구역/호기: ' + (item.unit_name || '-')),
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
