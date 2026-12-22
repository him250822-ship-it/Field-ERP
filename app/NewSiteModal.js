'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';

export default function NewSiteModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ site_name: '', region: '', address: '', model: '', service_type: '무상', replacement_status: '정상가동', note: '', unit_list: '' });

  async function handleSave(e) {
    e.preventDefault();
    const { error } = await supabase.from('sites').insert([form]);
    if (!error) { alert('등록되었습니다!'); onSaved(); onClose(); }
    else alert('오류: ' + error.message);
  }

  return React.createElement('div', { className: 'fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50' },
    React.createElement('form', { onSubmit: handleSave, className: 'bg-white rounded-xl p-5 w-full max-w-md space-y-2.5' },
      React.createElement('h3', { className: 'font-bold text-base' }, '신규 현장 등록'),
      React.createElement('input', { type: 'text', placeholder: '현장명 (필수)', value: form.site_name, onChange: e => setForm({ ...form, site_name: e.target.value }), className: 'w-full border rounded p-2 text-sm', required: true }),
      React.createElement('input', { type: 'text', placeholder: '구역/PCS 호기 목록 (예: 1호기, 2호기, 3호기)', value: form.unit_list, onChange: e => setForm({ ...form, unit_list: e.target.value }), className: 'w-full border border-blue-200 rounded p-2 text-sm' }),
      React.createElement('input', { type: 'text', placeholder: '현장 주소', value: form.address, onChange: e => setForm({ ...form, address: e.target.value }), className: 'w-full border rounded p-2 text-sm' }),
      React.createElement('input', { type: 'text', placeholder: '이메일 / 비고', value: form.note, onChange: e => setForm({ ...form, note: e.target.value }), className: 'w-full border rounded p-2 text-sm' }),
      React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
        React.createElement('select', { value: form.service_type, onChange: e => setForm({ ...form, service_type: e.target.value }), className: 'border rounded p-2 text-sm' },
          React.createElement('option', { value: '무상' }, '무상'),
          React.createElement('option', { value: '유상' }, '유상')
        ),
        React.createElement('input', { type: 'text', placeholder: '제품 모델', value: form.model, onChange: e => setForm({ ...form, model: e.target.value }), className: 'border rounded p-2 text-sm' })
      ),
      React.createElement('div', { className: 'flex gap-2 pt-2' },
        React.createElement('button', { type: 'button', onClick: onClose, className: 'flex-1 border py-2 rounded-lg text-sm' }, '취소'),
        React.createElement('button', { type: 'submit', className: 'flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-bold' }, '등록')
      )
    )
  );
}
