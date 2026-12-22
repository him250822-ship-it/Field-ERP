'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';

export function SiteDetailView({ site, histories, onBack, onDelete, onRefresh, isAdmin }) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ ...site });
  const siteHistories = histories.filter(h => h.site_name === site.site_name);

  async function handleUpdate(e) {
    e.preventDefault();
    const { error } = await supabase.from('sites').update({
      region: form.region, address: form.address, model: form.model,
      service_type: form.service_type, replacement_status: form.replacement_status, note: form.note
    }).eq('site_name', site.site_name);
    if (!error) { alert('수정되었습니다!'); setIsEditing(false); onRefresh(); }
    else alert('오류: ' + error.message);
  }

  return React.createElement('div', { className: 'bg-white p-5 rounded-xl border shadow-sm space-y-4' },
    React.createElement('div', { className: 'flex justify-between items-center' },
      React.createElement('button', { type: 'button', onClick: onBack, className: 'text-sm text-blue-600 font-bold' }, '← 현장 목록으로'),
      React.createElement('div', { className: 'flex gap-2' },
        React.createElement('button', { type: 'button', onClick: () => { setForm({ ...site }); setIsEditing(!isEditing); }, className: 'text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg font-bold' }, isEditing ? '취소' : '정보 수정'),
        isAdmin && React.createElement('button', { type: 'button', onClick: e => onDelete(e, site.site_name), className: 'text-xs bg-red-50 text-red-600 px-3 py-1.5 rounded-lg font-bold' }, '삭제')
      )
    ),
    isEditing
      ? React.createElement('form', { onSubmit: handleUpdate, className: 'bg-slate-50 p-4 rounded-xl border space-y-2.5' },
          React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
            React.createElement('select', { value: form.service_type || '무상', onChange: e => setForm({ ...form, service_type: e.target.value }), className: 'border rounded p-2 text-sm bg-white' },
              React.createElement('option', { value: '무상' }, '무상 사이트'),
              React.createElement('option', { value: '유상' }, '유상 사이트')
            ),
            React.createElement('input', { type: 'text', placeholder: '제품 모델', value: form.model || '', onChange: e => setForm({ ...form, model: e.target.value }), className: 'border rounded p-2 text-sm bg-white' })
          ),
          React.createElement('input', { type: 'text', placeholder: '현장 주소', value: form.address || '', onChange: e => setForm({ ...form, address: e.target.value }), className: 'w-full border rounded p-2 text-sm bg-white' }),
          React.createElement('input', { type: 'text', placeholder: '담당자 이메일 / 비고', value: form.note || '', onChange: e => setForm({ ...form, note: e.target.value }), className: 'w-full border rounded p-2 text-sm bg-white' }),
          React.createElement('input', { type: 'text', placeholder: '교체상황', value: form.replacement_status || '', onChange: e => setForm({ ...form, replacement_status: e.target.value }), className: 'w-full border rounded p-2 text-sm bg-white' }),
          React.createElement('button', { type: 'submit', className: 'w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-bold' }, '수정 저장')
        )
      : React.createElement('div', { className: 'border-b pb-3 space-y-1' },
          React.createElement('div', { className: 'flex justify-between items-center' },
            React.createElement('h2', { className: 'text-lg font-bold' }, site.site_name),
            React.createElement('span', { className: 'text-xs px-2.5 py-1 rounded font-bold bg-blue-100 text-blue-800' }, site.service_type)
          ),
          React.createElement('p', { className: 'text-xs text-slate-600' }, '모델: ' + (site.model || '-') + ' | 상태: ' + (site.replacement_status || '정상가동')),
          React.createElement('p', { className: 'text-xs text-slate-700 font-medium' }, '주소: ' + (site.address || '미등록')),
          site.note && React.createElement('p', { className: 'text-xs text-indigo-600' }, '이메일/비고: ' + site.note)
        ),
    React.createElement('h3', { className: 'font-bold text-sm' }, '누적 이력 (' + siteHistories.length + '건)'),
    React.createElement('div', { className: 'space-y-2' },
      siteHistories.map((h, i) => React.createElement('div', { key: h.id || i, className: 'p-3 bg-slate-50 rounded-lg border text-xs space-y-1' },
        React.createElement('div', { className: 'flex justify-between font-bold' },
          React.createElement('span', { className: 'text-blue-700' }, h.event_date + ' · ' + (h.category || '점검')),
          React.createElement('span', null, (h.attendees || []).join(', '))
        ),
        React.createElement('p', { className: 'whitespace-pre-line text-slate-700' }, h.action_detail || '')
      ))
    )
  );
}

export function NewSiteModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ site_name: '', region: '', address: '', model: '', service_type: '무상', replacement_status: '정상가동', note: '' });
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
