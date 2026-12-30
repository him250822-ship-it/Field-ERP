'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';
import UnitPicker from './UnitPicker';

export default function SiteEditForm({ site, onCancel, onSaved, onBack, isAdmin }) {
  const [form, setForm] = useState({ ...site });

  async function handleUpdate(e) {
    e.preventDefault();
    const newName = (form.site_name || '').trim();
    if (!newName) return alert('현장명을 입력하세요.');

    const { error } = await supabase.from('sites').update({
      site_name: newName, region: form.region, address: form.address, model: form.model,
      service_type: form.service_type, replacement_status: form.replacement_status, note: form.note
    }).eq('site_name', site.site_name);

    if (!error) {
      if (newName !== site.site_name) {
        await supabase.from('histories').update({ site_name: newName }).eq('site_name', site.site_name);
      }
      alert('현장 정보' + (newName !== site.site_name ? ' 및 누적 이력 현장명이 ' : '가 ') + '수정되었습니다!');
      onSaved();
      if (newName !== site.site_name) onBack();
      else onCancel();
    } else alert('수정 오류 (이미 같은 현장명이 있는지 확인하세요): ' + error.message);
  }

  return React.createElement('form', { onSubmit: handleUpdate, className: 'bg-slate-50 p-4 rounded-xl border space-y-2.5' },
    React.createElement('div', null,
      React.createElement('p', { className: 'text-xs font-extrabold text-blue-700 mb-1' }, '현장명 수정 (변경 시 기존 누적 이력도 자동 연동)'),
      React.createElement('input', { type: 'text', placeholder: '현장명', value: form.site_name || '', onChange: e => setForm({ ...form, site_name: e.target.value }), className: 'w-full border rounded p-2 text-sm font-bold bg-white', required: true })
    ),
    React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
      React.createElement('select', { value: form.service_type || '무상', onChange: e => setForm({ ...form, service_type: e.target.value }), className: 'border rounded p-2 text-sm bg-white' },
        React.createElement('option', { value: '무상' }, '무상 사이트'), React.createElement('option', { value: '유상' }, '유상 사이트')
      ),
      React.createElement('input', { type: 'text', placeholder: '제품 모델', value: form.model || '', onChange: e => setForm({ ...form, model: e.target.value }), className: 'border rounded p-2 text-sm bg-white' })
    ),
    React.createElement(UnitPicker, { siteName: site.site_name, unitListText: site.unit_list, selectedUnits: [], onChangeUnits: () => {}, manualUnit: '', onChangeManual: () => {}, onUnitSaved: onSaved, isAdmin }),
    React.createElement('input', { type: 'text', placeholder: '현장 주소', value: form.address || '', onChange: e => setForm({ ...form, address: e.target.value }), className: 'w-full border rounded p-2 text-sm bg-white' }),
    React.createElement('input', { type: 'text', placeholder: '담당자 이메일 / 비고', value: form.note || '', onChange: e => setForm({ ...form, note: e.target.value }), className: 'w-full border rounded p-2 text-sm bg-white' }),
    React.createElement('input', { type: 'text', placeholder: '교체상황', value: form.replacement_status || '', onChange: e => setForm({ ...form, replacement_status: e.target.value }), className: 'w-full border rounded p-2 text-sm bg-white' }),
    React.createElement('button', { type: 'submit', className: 'w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-bold' }, '수정 저장')
  );
}
