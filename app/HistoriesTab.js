'use client';
import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from './supabase';

export default function HistoriesTab({ mode, histories, onUploaded }) {
  const [search, setSearch] = useState('');

  // 키워드로 알맞은 칸 값을 자동으로 찾아주는 스마트 함수
  function findCol(row, keywords) {
    const keys = Object.keys(row);
    for (const kw of keywords) {
      const foundKey = keys.find(k => k.replace(/\s+/g, '').includes(kw));
      if (foundKey && row[foundKey] !== undefined && row[foundKey] !== '') {
        return String(row[foundKey]).trim();
      }
    }
    return '';
  }

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        // 전체 줄을 배열로 읽어서 '현장'이나 '날짜' 키워드가 있는 진짜 제목 줄을 자동 탐색
        const rawMatrix = XLSX.utils.sheet_to_json(ws, { header: 1 });
        let headerIdx = rawMatrix.findIndex(r =>
          Array.isArray(r) && r.some(cell => String(cell).includes('현장') || String(cell).includes('날짜'))
        );
        if (headerIdx === -1) headerIdx = 0;

        const rows = XLSX.utils.sheet_to_json(ws, { range: headerIdx });
        const siteMap = new Map();
        const list = [];

        rows.forEach(r => {
          const sName = findCol(r, ['현장명', '현장', '사이트']);
          if (!sName || sName === '현장명' || sName === '현장') return;

          const model = findCol(r, ['모델', '제품', '규격', '용량']);
          const service = findCol(r, ['서비스', '유형', '유상', '무상', '구분']) || '무상';
          const region = findCol(r, ['지역', '위치']) || sName.split('_')[0] || '';
          const address = findCol(r, ['주소']);

          if (!siteMap.has(sName)) {
            siteMap.set(sName, {
              site_name: sName, model, service_type: service, region, address, replacement_status: '정상가동'
            });
          }

          let dVal = findCol(r, ['날짜', '일자', '일시', '출장일']) || new Date().toISOString().split('T')[0];
          if (!isNaN(Number(dVal)) && Number(dVal) > 20000) {
            dVal = new Date((Number(dVal) - 25569) * 86400 * 1000).toISOString().split('T')[0];
          } else {
            dVal = dVal.replace(/[.\/]/g, '-').split(' ')[0];
            if (/^\d{2}-\d{2}-\d{2}$/.test(dVal)) dVal = '20' + dVal;
          }

          const attStr = findCol(r, ['출장자', '담당자', '작업자', '인원']);
          const attArr = attStr ? attStr.split(/[,/·\s]+/).map(x => x.trim()).filter(Boolean) : [];

          list.push({
            event_date: dVal,
            site_name: sName,
            model,
            address,
            attendees: attArr,
            headcount: attArr.length,
            category: findCol(r, ['출장목적', '목적', '카테고리', '증상', '고장', '서비스건']),
            replaced_parts: findCol(r, ['비고', '교체', '부품', '자재']),
            action_detail: findCol(r, ['조치내용', '조치', '내용', '상세', '처리'])
          });
        });

        if (siteMap.size === 0) {
          return alert('엑셀에서 현장 데이터를 찾지 못했습니다. 첫 번째 시트에 데이터가 있는지 확인해주세요.');
        }

        const { error: sErr } = await supabase.from('sites').upsert(Array.from(siteMap.values()), { onConflict: 'site_name' });
        if (sErr) return alert('현장 저장 오류 (수파베이스 연결 키를 확인해주세요): ' + sErr.message);

        if (list.length > 0) {
          const { error: hErr } = await supabase.from('histories').insert(list);
          if (hErr) return alert('이력 저장 오류: ' + hErr.message);
        }

        alert('업로드 성공! 현장 ' + siteMap.size + '곳, 이력 ' + list.length + '건이 자동 정리되었습니다.');
        onUploaded();
      } catch (err) {
        alert('파일 읽기 오류: ' + err.message);
      }
    };
    reader.readAsBinaryString(file);
  }

  if (mode === 'upload') {
    return React.createElement('div', { className: 'bg-white p-6 rounded-xl border text-center space-y-4' },
      React.createElement('h2', { className: 'font-bold text-base' }, '기존 엑셀 파일(.xlsx) 자동 인식 업로드'),
      React.createElement('p', { className: 'text-xs text-slate-500 leading-relaxed' }, '양식을 수정하지 않고 기존 엑셀 파일을 그대로 선택하시면, 제목과 키워드를 자동으로 찾아 현장과 이력을 분류해 줍니다.'),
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
