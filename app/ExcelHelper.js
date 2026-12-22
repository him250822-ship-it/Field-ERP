import * as XLSX from 'xlsx';
import { supabase } from './supabase';
import { parseSmartDate } from './DateHelper';

export function exportHistoriesToExcel(histories, startDate, endDate) {
  if (!histories || histories.length === 0) return alert('내보낼 이력이 없습니다.');
  const filtered = histories.filter(h => {
    const d = h.event_date || '';
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  });
  if (filtered.length === 0) return alert('선택한 기간에 해당하는 이력이 없습니다.');
  const rows = filtered.map(h => ({
    '날짜': h.event_date || '', '현장명': h.site_name || '',
    '인원': (h.attendees || []).join(', ') + (h.headcount ? ' (' + h.headcount + '명)' : ''),
    '소모자재': h.replaced_parts || '', '이력내용': h.action_detail || ''
  }));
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
  return text.includes('소모자재') ? (text.split(/소모자재\s*[:：-]?\s*/).pop() || '').trim() : text.trim();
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
      await supabase.from('sites').update({ address: cleanAddress, note: [s.note, email].filter(Boolean).join(' / ') }).eq('site_name', s.site_name);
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
      const data = new Uint8Array(evt.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      const siteMap = new Map();
      const list = [];

      wb.SheetNames.forEach(sheetName => {
        const ws = wb.Sheets[sheetName];
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1 });
        const hIdx = raw.findIndex(r => Array.isArray(r) && r.some(c => String(c).includes('현장') || String(c).includes('사이트')));
        if (hIdx === -1) return;
        const yrMatch = sheetName.match(/20\d{2}/);
        const dateState = { year: yrMatch ? Number(yrMatch[0]) : 2025, lastMonth: 0 };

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
            const attArr = findCol(r, ['출장자', '담당자', '작업자']).split(/[,/·\s]+/).map(x => x.trim()).filter(Boolean);
            list.push({
              event_date: parseSmartDate(rawDate, dateState), site_name: sName, model, address: cleanAddress,
              attendees: attArr, headcount: attArr.length, category: catText,
              replaced_parts: cleanParts(findCol(r, ['비고', '교체', '부품'])), action_detail: actionText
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
  reader.readAsArrayBuffer(file);
}


export function importAddressExcel(file, existingSites, onDone) {
  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      let updated = 0;

      // 괄호, 용량(2M, 3MW 등), 특수문자를 제거해 순수 핵심 이름만 남기는 도우미
      const normalize = (str) => String(str || '')
        .replace(/\(.*?\)|\[.*?\]/g, '')
        .replace(/\d+(\.\d+)?\s*(kw|mw|m|호기|단계|차)/gi, '')
        .replace(/[_\-\s·.,]/g, '')
        .toLowerCase();

      for (const sheetName of wb.SheetNames) {
        const ws = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });

        for (const row of rows) {
          if (!Array.isArray(row)) continue;
          const cells = row.map(c => String(c || '').trim()).filter(Boolean);
          if (cells.length < 2) continue;

          // 가로 행의 각 칸에서 설치장소(현장명), 주소, 이메일을 역할별로 자동 분류
          let placeCells = [];
          let addrCells = [];
          let foundEmails = [];

          for (const cell of cells) {
            if (cell.includes('설치장소') || cell.includes('현장명') || cell === '주소') continue;
            const { email, cleanAddress } = splitEmailAndAddress(cell);
            if (email) foundEmails.push(email);
            if (!cleanAddress) continue;

            // 주소 특징(도/시/군/구/읍/면/로/길 + 숫자)이 있으면 주소 칸으로 분류
            if (/(시|도|군|구|읍|면|동|리|로|길)\s*\d*/.test(cleanAddress) && cleanAddress.length >= 6) {
              addrCells.push(cleanAddress);
            } else {
              placeCells.push(cleanAddress);
            }
          }

          const placeRaw = placeCells.join(' ').trim();
          const finalAddr = addrCells.join(' ').trim();
          const finalEmail = foundEmails.join(', ');
          if (!placeRaw || !finalAddr) continue;

          const normPlace = normalize(placeRaw);
          const placeTokens = placeRaw.split(/[()_\-\s]+/).map(t => normalize(t)).filter(t => t.length >= 2);

          const matched = existingSites.filter(s => {
            const normSite = normalize(s.site_name);
            if (!normSite || !normPlace) return false;
            if (normSite.includes(normPlace) || normPlace.includes(normSite)) return true;
            return placeTokens.length > 0 && placeTokens.some(tk => tk.length >= 3 && normSite.includes(tk));
          });

          for (const site of matched) {
            const updateObj = { address: finalAddr };
            if (finalEmail) updateObj.note = finalEmail;
            await supabase.from('sites').update(updateObj).eq('site_name', site.site_name);
            await supabase.from('histories').update({ address: finalAddr }).eq('site_name', site.site_name);
            updated++;
          }
        }
      }
      alert('주소 매칭 완료! 총 ' + updated + '개 현장의 주소가 가로 행 기준으로 자동 반영되었습니다.');
      onDone();
    } catch (err) { alert('오류: ' + err.message); }
  };
  reader.readAsArrayBuffer(file);
}


export function importPartsExcel(file, onDone) {
  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      const partSet = new Set();

      wb.SheetNames.forEach(sheetName => {
        const ws = wb.Sheets[sheetName];
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1 });
        const hIdx = raw.findIndex(r => Array.isArray(r) && r.some(c => String(c).includes('품명') || String(c).includes('모델')));
        if (hIdx === -1) return;

        XLSX.utils.sheet_to_json(ws, { range: hIdx }).forEach(r => {
          const itemName = findCol(r, ['품명']);
          const modelName = findCol(r, ['모델명', '모델']);
          if (!itemName || itemName === '품명') return;
          const label = modelName ? itemName + ' (' + modelName + ')' : itemName;
          partSet.add(label);
        });
      });

      if (partSet.size === 0) return alert('엑셀에서 [품명] 열을 찾지 못했습니다.');
      const rows = Array.from(partSet).map(v => ({ option_type: 'part', option_value: v }));
      await supabase.from('master_options').upsert(rows, { onConflict: 'option_type,option_value' });
      alert('완료! 총 ' + rows.length + '종의 부품(품명·모델명)이 등록되었습니다.');
      onDone();
    } catch (err) { alert('품명 엑셀 오류: ' + err.message); }
  };
  reader.readAsArrayBuffer(file);
}


export function importPartsExcel(file, onDone) {
  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);
      // cellFormula: false 옵션으로 수식은 무시하고 눈에 보이는 결과 값만 읽기
      const wb = XLSX.read(data, { type: 'array', cellFormula: false, cellHTML: false });
      const partMap = new Map();

      wb.SheetNames.forEach(sheetName => {
        const ws = wb.Sheets[sheetName];
        // raw: false 로 엑셀 화면에 표시된 텍스트(계산된 숫자) 그대로 가져오기
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
        const hIdx = raw.findIndex(r => Array.isArray(r) && r.some(c => String(c).includes('품명')));
        if (hIdx === -1) return;

        const topRow = raw[hIdx] || [];
        const subRow = raw[hIdx + 1] || [];
        const maxCols = Math.max(topRow.length, subRow.length);

        let colItem = -1, colModel = -1, colTotal = -1, colNew = -1, colUsed = -1;
        for (let c = 0; c < maxCols; c++) {
          const headText = (String(topRow[c] || '') + ' ' + String(subRow[c] || '')).replace(/\s+/g, '');
          if (headText.includes('품명')) colItem = c;
          else if (headText.includes('모델')) colModel = c;
          else if (headText.includes('신품')) colNew = c;
          else if (headText.includes('탈거')) colUsed = c;
          else if (headText.includes('현재재고') || headText.includes('총재고') || headText === '재고' || headText === '수량') colTotal = c;
        }

        if (colItem === -1) return;
        // 화면에 보이는 글자에서 숫자와 마이너스 기호만 추출 (쉼표, '개', 공백 제거)
        const toVisibleNum = (v) => {
          const cleaned = String(v ?? '').replace(/,/g, '').match(/-?\d+/);
          return cleaned ? Math.max(0, parseInt(cleaned[0], 10)) : 0;
        };

        for (let r = hIdx + 1; r < raw.length; r++) {
          const row = raw[r];
          if (!Array.isArray(row)) continue;
          const itemName = String(row[colItem] || '').trim();
          if (!itemName || itemName === '품명' || itemName === '신품' || itemName === '탈거품') continue;

          const modelName = colModel !== -1 ? String(row[colModel] || '').trim() : '';
          let newQty = colNew !== -1 ? toVisibleNum(row[colNew]) : 0;
          let usedQty = colUsed !== -1 ? toVisibleNum(row[colUsed]) : 0;
          const totalQty = colTotal !== -1 ? toVisibleNum(row[colTotal]) : 0;

          if (newQty === 0 && usedQty === 0 && totalQty > 0) {
            newQty = totalQty;
          }

          const label = modelName ? itemName + ' (' + modelName + ')' : itemName;
          partMap.set(label, { option_type: 'part', option_value: label, new_qty: newQty, used_qty: usedQty });
        }
      });

      if (partMap.size === 0) return alert('엑셀에서 [품명] 열을 찾지 못했습니다.');
      const rows = Array.from(partMap.values());
      const { error } = await supabase.from('master_options').upsert(rows, { onConflict: 'option_type,option_value' });
      if (error) return alert('저장 오류: ' + error.message);

      alert('완료! 총 ' + rows.length + '종의 부품 수량(화면 표시 숫자 기준)이 정확히 반영되었습니다.');
      onDone();
    } catch (err) { alert('품명 엑셀 오류: ' + err.message); }
  };
  reader.readAsArrayBuffer(file);
}
