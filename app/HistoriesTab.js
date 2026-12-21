'use client';
import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from './supabase';

export default function HistoriesTab({ mode, histories, onUploaded }) {
  const [search, setSearch] = useState('');
  const [selectedHistory, setSelectedHistory] = useState(null);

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
        const siteMap = new Map();
        const list = [];

        // 엑셀 파일의 모든 시트(탭)를 전부 순회하며 데이터 수집
        wb.SheetNames.forEach(sheetName => {
          const ws = wb.Sheets[sheetName];
          const rawMatrix = XLSX.utils.sheet_to_json(ws, { header: 1 });
          const headerIdx = rawMatrix.findIndex(r =>
            Array.isArray(r) && r.some(cell => String(cell).includes('현장') || String(cell).includes('사이트'))
          );
          if (headerIdx === -1) return;

          const rows = XLSX.utils.sheet_to_json(ws, { range: headerIdx });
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

            const rawDate = findCol(r, ['날짜', '일자', '일시', '출장일']);
            const actionText = findCol(r, ['조치내역', '조치내용', '조치', '내용', '상세', '처리']);
            const categoryText = findCol(r, ['출장목적', '목적', '카테고리', '증상', '고장', '서비스건']);

            // 날짜나 조치내역 중 하나라도 있으면 이력으로 추가
            if (rawDate || actionText || categoryText) {
              let dVal = rawDate || new Date().toISOString().split('T')[0];
              if (!isNaN(Number(dVal)) && Number(dVal) > 20000) {
                dVal = new Date((Number(dVal) - 25569) * 86400 * 1000).toISOString().split('T')[0];
              } else {
                dVal = dVal.replace(/[.\/]/g, '-').split(' ')[0];
                if (/^\d{2}-\d{2}-\d{2}$/.test(dVal)) dVal = '20' + dVal;
                if (!/^\d{4}-\d{2}-\d{2}$/.test(dVal)) dVal = new Date().toISOString().split('T')[0];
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
                category: categoryText,
                replaced_parts: findCol(r, ['비고', '교체', '부품', '자재']),
                action_detail: actionText
              });
            }
          });
        });

        if (siteMap.size === 0) {
          return alert('엑셀 시트에서 현장 데이터를 찾지 못했습니다.');
        }

        const { error: sErr } = await supabase.from('sites').upsert(Array.from(siteMap.values()), { onConflict: 'site_name' });
        if (sErr) return alert('현장 저장 오류: ' + sErr.message);

        if (list.length > 0) {
          const { error: hErr } = await supabase.from('histories').insert(list);
          if (hErr) return alert('이력 저장 오류: ' + hErr.message);
        }

        alert('전체 시트 업로드 완료! 현장 ' + siteMap.size + '곳, 이력 ' + list.length + '건이 등록되었습니다.');
        onUploaded();
      } catch (err) {
        alert('파일 읽기 오류: ' + err.message);
      }
    };
    reader.readAsBinaryString(file);
  }

  async function handleDelete(id) {
    if (!confirm('이 이력을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('histories').delete().eq('id', id);
    if (!error) {
      setSelectedHistory(null);
      onUploaded();
    }
  }

  if (mode === 'upload') {
    return React.createElement('div', { className: 'bg-white p-6 rounded-xl border text-center space-y-4' },
      React.createElement('h2', { className: 'font-bold text-base' }, '기존 엑셀 파일(.xlsx) 전체 시트 자동 업로드'),
      React.createElement('p', { className: 'text-xs text-slate-500 leading-relaxed' }, '엑셀 파일 안의 모든 탭(시트)을 자동으로 탐색하여 현장 목록과 과거 수십·수백 건의 이력을 한 번에 등록합니다.'),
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
    filtered.map((h, idx) => React.createElement('div', {
      key: h.id || idx,
      onClick: () => setSelectedHistory(h),
      className: 'bg-white p-4 rounded-xl border shadow-sm hover:border-blue-500 cursor-pointer space-y-1.5 active:bg-blue-50'
    },
      React.createElement('div', { className: 'flex justify-between items-center' },
        React.createElement('span', { className: 'font-bold text-sm text-blue-700' }, h.site_name),
        React.createElement('span', { className: 'text-xs text-slate-500' }, h.event_date)
      ),
      React.createElement('div', { className: 'flex flex-wrap gap-1.5 text-xs' },
        h.category && React.createElement('span', { className: 'bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-medium' }, h.category),
        h.replaced_parts && React.createElement('span', { className: 'bg-amber-50 text-amber-700 px-2 py-0.5 rounded' }, '교체: ' + h.replaced_parts),
        h.attendees?.length > 0 && React.createElement('span', { className: 'bg-slate-100 text-slate-600 px-2 py-0.5 rounded' }, '출장: ' + h.attendees.join(', '))
      ),
      React.createElement('p', { className: 'text-xs text-slate-700 line-clamp-2 bg-slate-50 p-2 rounded-lg' }, h.action_detail || '상세 내용 없음'),
      React.createElement('p', { className: 'text-xs text-blue-600 font-medium text-right' }, '눌러서 전체 내용 보기 →')
    )),

    selectedHistory && React.createElement('div', { className: 'fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50' },
      React.createElement('div', { className: 'bg-white rounded-xl p-5 w-full max-w-lg max-h-[85vh] overflow-y-auto space-y-3' },
        React.createElement('div', { className: 'flex justify-between items-start border-b pb-3' },
          React.createElement('div', null,
            React.createElement('h3', { className: 'font-bold text-base text-blue-700' }, selectedHistory.site_name),
            React.createElement('p', { className: 'text-xs text-slate-500 mt-0.5' }, selectedHistory.event_date + ' · 모델: ' + (selectedHistory.model || '-'))
          ),
          React.createElement('button', { type: 'button', onClick: () => setSelectedHistory(null), className: 'text-sm font-bold text-slate-500 px-2' }, '✕ 닫기')
        ),
        React.createElement('div', { className: 'text-xs space-y-1.5 bg-slate-50 p-3 rounded-lg' },
          React.createElement('p', null, '• 서비스건/증상: ' + (selectedHistory.category || '-')),
          React.createElement('p', null, '• 출장자 (' + (selectedHistory.headcount || 0) + '명): ' + ((selectedHistory.attendees || []).join(', ') || '-')),
          React.createElement('p', null, '• 교체부품/비고: ' + (selectedHistory.replaced_parts || '-'))
        ),
        React.createElement('div', null,
          React.createElement('p', { className: 'text-xs font-bold text-slate-700 mb-1' }, '상세 조치내역'),
          React.createElement('div', { className: 'text-xs text-slate-800 whitespace-pre-line bg-white border rounded-lg p-3 leading-relaxed' }, selectedHistory.action_detail || '내용 없음')
        ),
        React.createElement('div', { className: 'flex gap-2 pt-2' },
          React.createElement('button', { type: 'button', onClick: () => handleDelete(selectedHistory.id), className: 'px-4 py-2 rounded-lg text-xs font-bold bg-red-50 text-red-600' }, '이력 삭제'),
          React.createElement('button', { type: 'button', onClick: () => setSelectedHistory(null), className: 'flex-1 bg-blue-600 text-white py-2 rounded-lg text-xs font-bold' }, '확인')
        )
      )
    )
  );
}
