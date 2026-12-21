import * as XLSX from 'xlsx';
import { supabase } from './supabase';

// 핵심 5가지 항목(날짜, 현장명, 인원, 소모자재, 이력내용)만 엑셀로 다운로드
export function exportHistoriesToExcel(histories, startDate, endDate) {
  if (!histories || histories.length === 0) return alert('내보낼 이력이 없습니다.');

  const filtered = histories.filter(h => {
    const d = h.event_date || '';
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  });

  if (filtered.length === 0) return alert('선택한 기간에 해당하는 이력이 없습니다.');

  const rows = filtered.map(h => {
    const names = (h.attendees || []).join(', ');
    const countText = h.headcount ? '(' + h.headcount + '명)' : '';
    return {
      '날짜': h.event_date || '',
      '현장명': h.site_name || '',
      '인원': names ? names + ' ' + countText : '',
      '소모자재': h.replaced_parts || '',
      '이력내용': h.action_detail || ''
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '출장및고장이력');

  const label = (startDate || endDate) ? (startDate || '처음') + '_' + (endDate || '현재') : new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, '현장_출장및고장이력_' + label + '.xlsx');
}


function findCol(row, keywords) {
  const keys = Object.keys(row);
  for (const kw of keywords) {
    const found = keys.find(k => k.replace(/\s+/g, '').includes(kw));
    if (found && row[found] !== undefined && row[found] !== '') return String(row[found]).trim();
  }
  return '';
}

function cleanParts(text) {
  if (!text) return '';
  if (text.includes('소모자재')) {
    const arr = text.split(/소모자재\s*[:：-]?\s*/);
    return (arr[arr.length - 1] || '').trim();
  }
  return text.trim();
}

function splitEmailAndAddress(text) {
  if (!text) return { email: '', cleanAddress: '' };
  const regex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const emails = text.match(regex) || [];
  const cleanAddress = text.replace(regex, '').replace(/^[\s,\/\-:]+|[\s,\/\-:]+$/g, '').trim();
  return { email: emails.join(', '), cleanAddress };
}

export async function cleanExistingAddresses(sites, onDone) {
  let fixed = 0;
  for (const s of sites) {
    if (s.address && s.address.includes('@')) {
      const { email, cleanAddress } = splitEmailAndAddress(s.address);
      const mergedNote = [s.note, email].filter(Boolean).join(' / ');
      await supabase.from('sites').update({ address: cleanAddress, note: mergedNote }).eq('site_name', s.site_name);
      await supabase.from('histories').update({ address: cleanAddress }).eq('site_name', s.site_name);
      fixed++;
    }
  }
  alert('정리 완료! 총 ' + fixed + '개 현장의 이메일과 주소를 분리했습니다.');
  onDone();
}

export function importExcelFile(file, onDone) {
  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      const wb = XLSX.read(evt.target.result, { type: 'binary' });
      const siteMap = new Map();
      const list = [];
      wb.SheetNames.forEach(sheetName => {
        const ws = wb.Sheets[sheetName];
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1 });
        const hIdx = raw.findIndex(r => Array.isArray(r) && r.some(c => String(c).includes('현장') || String(c).includes('사이트')));
        if (hIdx === -1) return;
        XLSX.utils.sheet_to_json(ws, { range: hIdx }).forEach(r => {
          const sName = findCol(r, ['현장명', '현장', '사이트']);
          if (!sName || sName === '현장명' || sName === '현장') return;
          const model = findCol(r, ['모델', '제품', '규격']);
          const service = findCol(r, ['서비스', '유형', '유상', '무상']) || '무상';
          const { email, cleanAddress } = splitEmailAndAddress(findCol(r, ['주소']));
          if (!siteMap.has(sName)) {
            siteMap.set(sName, { site_name: sName, model, service_type: service, region: sName.split('_')[0] || '', address: cleanAddress, note: email, replacement_status: '정상가동' });
          }
          const rawDate = findCol(r, ['날짜', '일자', '일시']);
          const actionText = findCol(r, ['조치내역', '조치내용', '조치', '내용']);
          const catText = findCol(r, ['출장목적', '목적', '카테고리', '증상', '고장']);
          if (rawDate || actionText || catText) {
            let dVal = rawDate || new Date().toISOString().split('T')[0];
            if (!isNaN(Number(dVal)) && Number(dVal) > 20000) dVal = new Date((Number(dVal) - 25569) * 86400 * 1000).toISOString().split('T')[0];
            else {
              dVal = dVal.replace(/[.\/]/g, '-').split(' ')[0];
              if (/^\d{2}-\d{2}-\d{2}$/.test(dVal)) dVal = '20' + dVal;
              if (!/^\d{4}-\d{2}-\d{2}$/.test(dVal)) dVal = new Date().toISOString().split('T')[0];
            }
            const attArr = findCol(r, ['출장자', '담당자', '작업자']).split(/[,/·\s]+/).map(x => x.trim()).filter(Boolean);
            list.push({
              event_date: dVal, site_name: sName, model, address: cleanAddress, attendees: attArr, headcount: attArr.length,
              category: catText, replaced_parts: cleanParts(findCol(r, ['비고', '교체', '부품'])), action_detail: actionText
            });
          }
        });
      });
      if (siteMap.size === 0) return alert('현장 데이터를 찾지 못했습니다.');
      await supabase.from('sites').upsert(Array.from(siteMap.values()), { onConflict: 'site_name' });
      if (list.length > 0) await supabase.from('histories').insert(list);
      alert('완료! 현장 ' + siteMap.size + '곳, 이력 ' + list.length + '건이 등록되었습니다.');
      onDone();
    } catch (err) { alert('오류: ' + err.message); }
  };
  reader.readAsBinaryString(file);
}

export function importAddressExcel(file, existingSites, onDone) {
  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      const wb = XLSX.read(evt.target.result, { type: 'binary' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
      let updated = 0;
      for (const row of rows) {
        if (!Array.isArray(row)) continue;
        const cells = row.map(c => String(c || '').trim()).filter(Boolean);
        if (cells.length < 2) continue;
        const place = cells[0];
        const rawRight = cells.slice(1).join(' ');
        if (place.includes('설치') || rawRight.length < 4) continue;
        const { email, cleanAddress } = splitEmailAndAddress(rawRight);
        const cleanPlace = place.replace(/[()_\-\s]/g, '').toLowerCase();
        const kws = place.split(/[()_\-\s]+/).filter(w => w.length >= 2);
        const matched = existingSites.filter(s => {
          const cleanSite = s.site_name.replace(/[()_\-\s]/g, '').toLowerCase();
          if (cleanSite.includes(cleanPlace) || cleanPlace.includes(cleanSite)) return true;
          return kws.length > 0 && kws.every(k => s.site_name.toLowerCase().includes(k.toLowerCase()));
        });
        for (const site of matched) {
          const data = { address: cleanAddress };
          if (email) data.note = email;
          await supabase.from('sites').update(data).eq('site_name', site.site_name);
          await supabase.from('histories').update({ address: cleanAddress }).eq('site_name', site.site_name);
          updated++;
        }
      }
      alert('완료! 총 ' + updated + '개 현장의 주소와 이메일이 분리·반영되었습니다.');
      onDone();
    } catch (err) { alert('오류: ' + err.message); }
  };
  reader.readAsBinaryString(file);
}
