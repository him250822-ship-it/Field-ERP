'use client';
import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from './supabase';

export default function HistoriesTab({ mode, histories, onUploaded }) {
  const [search, setSearch] = useState('');

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'binary' });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
        const siteMap = new Map();
        const list = [];

        rows.forEach(r => {
          const sName = String(r['현장명'] || '').trim();
          if (!sName) return;
          const model = String(r['제품 모델'] || r['제품모델'] || '').trim();
          const service = String(r['서비스 유형'] || r['서비스유형'] || '무상').trim();
          if (!siteMap.has(sName)) {
            siteMap.set(sName, { site_name: sName, model, service_type: service, region: sName.split('_')[0] || '', replacement_status: '정상가동' });
          }
          let dVal = r['날짜'] || r['발생일자'] || new Date().toISOString().split('T')[0];
          if (typeof dVal === 'number') {
            dVal = new Date((dVal - 25569) * 86400 * 1000).toISOString().split('T')[0];
          } else {
            dVal = String(dVal).replace(/\./g, '-').trim();
            if (/^\d{2}-\d{2}-\d{2}$/.test(dVal)) dVal = '20' + dVal;
          }
          const attArr = String(r['출장자'] || '').split(/[,/·\s]+/).map(x => x.trim()).filter(Boolean);
          list.push({
            event_date: dVal, site_name: sName, model, attendees: attArr, headcount: attArr.length,
            category: String(r['출장목적'] || r['고장카테고리'] || '').trim(),
            replaced_parts: String(r['비고'] || r['교체부품'] || '').trim(),
            action_detail: String(r['조치내용'] || '').trim()
          });
        });

        if (siteMap.size > 0) await supabase.from('sites').upsert(Array.from(siteMap.values()), { onConflict: 'site_name' });
        if (list.length > 0) await supabase.from('histories').insert(list);
        alert('업로드 완료! 현장 ' + siteMap.size + '곳, 이력 ' + list.length + '건이 등록되었습니다.');
        onUploaded();
      } catch (err) {
        alert('엑셀 파일 형식을 확인해주세요.');
      }
    };
    reader.readAsBinaryString(file);
  }

  if (mode === 'upload') {
    return React.createElement('div', { className: 'bg-white p-6 rounded-xl border text-center space-y-4' },
      React.createElement('h2', { className: 'font-bold text-base' }, '기존 엑셀 파일(.xlsx) 한 번에 불러오기'),
      React.createElement('p', { className: 'text-xs text-slate-500' }, '첫 줄 제목(날짜, 현장명, 제품 모델, 출장목적, 서비스 유형, 출장자, 비고, 조치내용)이 포함된 파일을 선택하세요.'),
      React.createElement('label', { className: 'inline-block bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer' },
        '엑셀 파일 선택하기',
        React.createElement('input', { type: 'file', accept: '.xlsx,.xls,.csv', onChange: handleFile, className: 'hidden' })
      )
    );
  }

  const filtered = histories.filter(h =>
    h.site_name.toLowerCase().includes(search.toLowerCase()) ||
    (h.category || '').toLowerCase().includes(search.toLowerCase()) ||
    (h.action_detail || '').toLowerCase().includes(search.toLowerCase())
  );

  return React.createElement('div', { className: 'space-y-3' },
    React.createElement('input', { type: 'text', value: search, onChange: e => setSearch(e.target.value), placeholder: '현장명, 고장증상, 조치내용 검색...', className: 'w-full border rounded-lg px-3 py-2 text-sm bg-white' }),
    filtered.map(h => React.createElement('div', { key: h.id, className: 'bg-white p-4 rounded-xl border space-y-1.5' },
      React.createElement('div', { className: 'flex justify-between items-center' },
        React.createElement('span', { className: 'font-bold text-sm text-blue-700' }, h.site_name),
        React.createElement('span', { className: 'text-xs text-slate-500' }, h.event_date)
      ),
      React.createElement('div', { className: 'flex flex-wrap gap-1.5 text-xs' },
        h.category && React.createElement('span', { className: 'bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-medium' }, h.category),
        h.replaced_parts && React.createElement('span', { className: 'bg-amber-50 text-amber-700 px-2 py-0.5 rounded' }, '교체: ' + h.replaced_parts),
        h.attendees?.length > 0 && React.createElement('span', { className: 'bg-slate-100 text-slate-600 px-2 py-0.5 rounded' }, '출장: ' + h.attendees.join(', '))
      ),
      React.createElement('p', { className: 'text-xs text-slate-700 whitespace-pre-line bg-slate-50 p-2.5 rounded-lg' }, h.action_detail)
    ))
  );
}
