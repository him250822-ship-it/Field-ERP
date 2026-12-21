import * as XLSX from 'xlsx';
import { supabase } from './supabase';

export function exportHistoriesToExcel(histories) {
  if (!histories || histories.length === 0) return alert('내보낼 이력 데이터가 없습니다.');
  const rows = histories.map(h => ({
    '발생일자': h.event_date || '', '현장명': h.site_name || '', '제품 모델': h.model || '',
    '현장주소': h.address || '', '출장목적': h.category || '', '출장자': (h.attendees || []).join(', '),
    '인원수': h.headcount || 0, '교체부품': h.replaced_parts || '', '상세 조치내역': h.action_detail || ''
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '출장및고장이력');
  XLSX.writeFile(wb, '현장_출장및고장이력_' + new Date().toISOString().split('T')[0] + '.xlsx');
}

function findCol(row, keywords) {
  const keys = Object.keys(row);
  for (const kw of keywords) {
    const found = keys.find(k => k.replace(/\s+/g, '').includes(kw));
    if (found && row[found] !== undefined && row[found] !== '') return String(row[found]).trim();
  }
  return '';
}

// '소모자재 :' 또는 '소모자재:' 앞부분을 깔끔하게 잘라내는 함수
function cleanPartsText(rawText) {
  if (!rawText) return '';
  if (rawText.includes('소모자재')) {
    const parts = rawText.split(/소모자재\s*[:：-]?\s*/);
    return (parts[parts.length - 1] || '').trim();
  }
  return rawText.trim();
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
          const region = findCol(r, ['지역', '위치']) || sName.split('_')[0] || '';
          const address = findCol(r, ['주소']);

          if (!siteMap.has(sName)) {
            siteMap.set(sName, { site_name: sName, model, service_type: service, region, address, replacement_status: '정상가동' });
          }

          const rawDate = findCol(r, ['날짜', '일자', '일시', '출장일']);
          const actionText = findCol(r, ['조치내역', '조치내용', '조치', '내용', '상세']);
          const catText = findCol(r, ['출장목적', '목적', '카테고리', '증상', '고장']);

          if (rawDate || actionText || catText) {
            let dVal = rawDate || new Date().toISOString().split('T')[0];
            if (!isNaN(Number(dVal)) && Number(dVal) > 20000) {
              dVal = new Date((Number(dVal) - 25569) * 86400 * 1000).toISOString().split('T')[0];
            } else {
              dVal = dVal.replace(/[.\/]/g, '-').split(' ')[0];
              if (/^\d{2}-\d{2}-\d{2}$/.test(dVal)) dVal = '20' + dVal;
              if (!/^\d{4}-\d{2}-\d{2}$/.test(dVal)) dVal = new Date().toISOString().split('T')[0];
            }
            const attArr = findCol(r, ['출장자', '담당자', '작업자']).split(/[,/·\s]+/).map(x => x.trim()).filter(Boolean);
            const rawParts = findCol(r, ['비고', '교체', '부품']);

            list.push({
              event_date: dVal, site_name: sName, model, address, attendees: attArr, headcount: attArr.length,
              category: catText, replaced_parts: cleanPartsText(rawParts), action_detail: actionText
            });
          }
        });
      });

      if (siteMap.size === 0) return alert('엑셀에서 현장 데이터를 찾지 못했습니다.');
      await supabase.from('sites').upsert(Array.from(siteMap.values()), { onConflict: 'site_name' });
      if (list.length > 0) await supabase.from('histories').insert(list);
      alert('완료! 현장 ' + siteMap.size + '곳, 이력 ' + list.length + '건이 깔끔하게 등록되었습니다.');
      onDone();
    } catch (err) {
      alert('엑셀 오류: ' + err.message);
    }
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
      let updatedCount = 0;

      for (const row of rows) {
        if (!Array.isArray(row)) continue;
        const cells = row.map(c => String(c || '').trim()).filter(Boolean);
        if (cells.length < 2) continue;
        const placeName = cells[0];
        const addrText = cells.slice(1).join(' ');
        if (placeName.includes('설치') || addrText.length < 4) continue;

        const cleanPlace = placeName.replace(/[()_\-\s]/g, '').toLowerCase();
        const keywords = placeName.split(/[()_\-\s]+/).filter(w => w.length >= 2);

        const matchedSites = existingSites.filter(s => {
          const cleanSite = s.site_name.replace(/[()_\-\s]/g, '').toLowerCase();
          if (cleanSite.includes(cleanPlace) || cleanPlace.includes(cleanSite)) return true;
          return keywords.length > 0 && keywords.every(kw => s.site_name.toLowerCase().includes(kw.toLowerCase()));
        });

        for (const site of matchedSites) {
          await supabase.from('sites').update({ address: addrText }).eq('site_name', site.site_name);
          await supabase.from('histories').update({ address: addrText }).eq('site_name', site.site_name);
          updatedCount++;
        }
      }
      alert('주소 업데이트 완료! 총 ' + updatedCount + '개 현장의 주소가 반영되었습니다.');
      onDone();
    } catch (err) {
      alert('주소 엑셀 처리 오류: ' + err.message);
    }
  };
  reader.readAsBinaryString(file);
}
