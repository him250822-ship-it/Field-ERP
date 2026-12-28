'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';
import KoreaMap from './KoreaMap';

export default function PmsTab({ isAdmin }) {
  const [pmsList, setPmsList] = useState([]);
  const [zoneFilter, setZoneFilter] = useState('전체');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ zone: '수도권', site_name: '', spec: '', url: 'http://', note: '' });

  async function loadPms() {
    const { data } = await supabase.from('pms_sites').select('*').order('id');
    if (data) setPmsList(data);
  }

  useEffect(() => { loadPms(); }, []);

  const customCounts = { 수도권: 0, 강원권: 0, 충청권: 0, 경상권: 0, 전라권: 0, 제주권: 0 };
  pmsList.forEach(p => { if (customCounts[p.zone] !== undefined) customCounts[p.zone]++; });

  const filtered = pmsList.filter(p => {
    const mZone = zoneFilter === '전체' || p.zone === zoneFilter;
    const q = search.toLowerCase();
    const mSearch = p.site_name.toLowerCase().includes(q) || (p.url || '').includes(q) || (p.note || '').toLowerCase().includes(q);
    return mZone && mSearch;
  });

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.site_name.trim() || !form.url.trim()) return alert('현장명과 접속 IP(URL)를 입력하세요.');
    const { error } = await supabase.from('pms_sites').insert([form]);
    if (!error) {
      alert('PMS 사이트가 등록되었습니다!');
      setForm({ zone: '수도권', site_name: '', spec: '', url: 'http://', note: '' });
      setShowAdd(false);
      loadPms();
    } else alert('등록 오류: ' + error.message);
  }

  async function handleEditUrl(item) {
    const nextUrl = prompt('[' + item.site_name + '] 수정할 접속 IP(URL)를 입력하세요:', item.url);
    if (!nextUrl || !nextUrl.trim() || nextUrl.trim() === item.url) return;
    const { error } = await supabase.from('pms_sites').update({ url: nextUrl.trim() }).eq('id', item.id);
    if (!error) loadPms();
  }

  async function handleDelete(item) {
    if (!confirm('[' + item.site_name + '] PMS 항목을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('pms_sites').delete().eq('id', item.id);
    if (!error) loadPms();
  }

  return React.createElement('div', { className: 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' },
    React.createElement('div', { className: 'lg:col-span-5' },
      React.createElement(KoreaMap, { sites: [], selectedZone: zoneFilter, onSelectZone: setZoneFilter, customCounts, title: '상업용 ESS PMS 권역 현황' })
    ),
    React.createElement('div', { className: 'lg:col-span-7 space-y-3' },
      React.createElement('div', { className: 'flex gap-2' },
        React.createElement('input', { type: 'text', value: search, onChange: e => setSearch(e.target.value), placeholder: '현장명, IP 주소, 망 구분(LGE망 등) 검색...', className: 'flex-1 border rounded-lg px-3 py-2 text-sm bg-white' }),
        isAdmin && React.createElement('button', { type: 'button', onClick: () => setShowAdd(!showAdd), className: 'bg-blue-600 text-white px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap' }, showAdd ? '취소' : '+ PMS 추가')
      ),
      showAdd && isAdmin && React.createElement('form', { onSubmit: handleAdd, className: 'bg-white p-4 rounded-xl border space-y-2 text-xs' },
        React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
          React.createElement('select', { value: form.zone, onChange: e => setForm({ ...form, zone: e.target.value }), className: 'border rounded p-2' },
            ['수도권', '강원권', '충청권', '경상권', '전라권', '제주권'].map(z => React.createElement('option', { key: z, value: z }, z))
          ),
          React.createElement('input', { type: 'text', placeholder: '현장명 (필수)', value: form.site_name, onChange: e => setForm({ ...form, site_name: e.target.value }), className: 'border rounded p-2', required: true })
        ),
        React.createElement('div', { className: 'grid grid-cols-2 gap-2' },
          React.createElement('input', { type: 'text', placeholder: '용량/규격 (예: 1M x2)', value: form.spec, onChange: e => setForm({ ...form, spec: e.target.value }), className: 'border rounded p-2' }),
          React.createElement('input', { type: 'text', placeholder: '비고 (예: LGE망, web only)', value: form.note, onChange: e => setForm({ ...form, note: e.target.value }), className: 'border rounded p-2' })
        ),
        React.createElement('input', { type: 'text', placeholder: '접속 URL (예: http://121.149.8)', value: form.url, onChange: e => setForm({ ...form, url: e.target.value }), className: 'w-full border rounded p-2', required: true }),
        React.createElement('button', { type: 'submit', className: 'w-full bg-blue-600 text-white py-2 rounded-lg font-bold' }, 'PMS 사이트 저장')
      ),
      React.createElement('div', { className: 'text-xs font-bold text-slate-600 px-1' },
        (zoneFilter === '전체' ? '전국 전체 PMS' : zoneFilter + ' PMS') + ' (' + filtered.length + '개소)'
      ),
      React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-2.5' },
        filtered.map(item => React.createElement('div', { key: item.id, className: 'bg-white p-3.5 rounded-xl border shadow-sm space-y-2' },
          React.createElement('div', { className: 'flex justify-between items-start gap-2' },
            React.createElement('div', { className: 'min-w-0' },
              React.createElement('p', { className: 'font-bold text-sm text-slate-900 truncate' }, item.site_name),
              React.createElement('p', { className: 'text-[11px] text-slate-500' }, item.zone + (item.spec ? ' · ' + item.spec : '') + (item.note ? ' · ' + item.note : ''))
            ),
            React.createElement('a', {
              href: item.url, target: '_blank', rel: 'noopener noreferrer',
              className: 'bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 shadow-sm'
            }, '접속 ↗')
          ),
          React.createElement('div', { className: 'flex justify-between items-center bg-slate-50 px-2.5 py-1 rounded-lg border text-[11px] text-slate-600' },
            React.createElement('span', { className: 'truncate font-mono' }, item.url.replace(/^https?:\/\//, '')),
            isAdmin && React.createElement('div', { className: 'flex gap-1.5 shrink-0 ml-2' },
              React.createElement('button', { type: 'button', onClick: () => handleEditUrl(item), className: 'text-blue-600 font-bold' }, '수정'),
              React.createElement('button', { type: 'button', onClick: () => handleDelete(item), className: 'text-red-500 font-bold' }, '삭제')
            )
          )
        ))
      )
    )
  );
}
