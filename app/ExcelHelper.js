import * as XLSX from 'xlsx';
import { supabase } from './supabase';
import { parseSmartDate } from './DateHelper';

function applyAutoColWidth(ws, rows) {
  if (!rows || rows.length === 0) return;
  const keys = Object.keys(rows[0]);
  ws['!cols'] = keys.map(key => {
    let maxLen = key.length * 2 + 4;
    rows.forEach(r => {
      const lines = String(r[key] || '').split('\n');
      lines.forEach(line => {
        const len = line.replace(/[^\x00-\xff]/g, 'xx').length + 3;
        if (len > maxLen) maxLen = len;
      });
    });
    return { wch: Math.min(Math.max(maxLen, 12), 65) };
  });
}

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
    '날짜': h.event_date || '',
    '현장명': h.site_name || '',
    '구역/호기': h.unit_name || '-',
    '인원': (h.attendees || []).join(', ') + (h.headcount ? ' (' + h.headcount + '명)' : ''),
    '소모자재': h.replaced_parts || '',
    '이력내용': (h.action_detail || '').replace(/\r?\n/g, ' / ')
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  applyAutoColWidth(ws, rows);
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
      const partMap = new Map();

      // 셀의 수식이 아닌 '계산된 실제 값(v)'만 정확히 꺼내는 함수
      const getVal = (ws, r, c) => {
        if (c < 0) return '';
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = ws[addr];
        if (!cell) return '';
        return cell.v !== undefined ? String(cell.v).trim() : (cell.w ? String(cell.w).trim() : '');
      };

      const toNum = (v) => {
        const m = String(v ?? '').replace(/,/g, '').match(/^-?\d+(\.\d+)?$/);
        return m ? Math.max(0, Math.round(parseFloat(m[0]))) : 0;
      };

      wb.SheetNames.forEach(sheetName => {
        const ws = wb.Sheets[sheetName];
        if (!ws || !ws['!ref']) return;
        const range = XLSX.utils.decode_range(ws['!ref']);

        let hRow = -1, colItem = -1, colModel = -1, colTotal = -1, colNew = -1, colUsed = -1;

        for (let r = range.s.r; r <= Math.min(range.e.r, 30); r++) {
          let tmpItem = -1, tmpModel = -1, tmpTotal = -1, tmpNew = -1, tmpUsed = -1;
          for (let c = range.s.c; c <= range.e.c; c++) {
            const h = getVal(ws, r, c).replace(/\s+/g, '');
            if (h === '품명' || (h.includes('품명') && tmpItem === -1)) tmpItem = c;
            else if (h.includes('모델')) tmpModel = c;
            else if (h === '신품') tmpNew = c;
            else if (h.includes('탈거')) tmpUsed = c;
            else if (h.includes('현재재고')) tmpTotal = c;
          }
          if (tmpItem !== -1 && (tmpNew !== -1 || tmpUsed !== -1)) {
            hRow = r; colItem = tmpItem; colModel = tmpModel; colTotal = tmpTotal; colNew = tmpNew; colUsed = tmpUsed;
            break;
          }
        }

        if (hRow === -1) return;

        for (let r = hRow + 1; r <= range.e.r; r++) {
          const itemName = getVal(ws, r, colItem);
          if (!itemName || itemName === '품명') continue;

          const modelName = getVal(ws, r, colModel);
          let newQty = toNum(getVal(ws, r, colNew));
          let usedQty = toNum(getVal(ws, r, colUsed));
          const totalQty = toNum(getVal(ws, r, colTotal));

          if (newQty === 0 && usedQty === 0 && totalQty > 0) newQty = totalQty;

          const label = modelName ? itemName + ' (' + modelName + ')' : itemName;
          const prev = partMap.get(label) || { option_type: 'part', option_value: label, new_qty: 0, used_qty: 0 };
          partMap.set(label, {
            option_type: 'part',
            option_value: label,
            new_qty: prev.new_qty + newQty,
            used_qty: prev.used_qty + usedQty
          });
        }
      });

      if (partMap.size === 0) return alert('엑셀에서 [품명]과 [신품/탈거품] 열을 찾지 못했습니다.');
      const rows = Array.from(partMap.values());
      const { error } = await supabase.from('master_options').upsert(rows, { onConflict: 'option_type,option_value' });
      if (error) return alert('저장 오류: ' + error.message);

      // 첫 번째 부품 예시를 알림창에 직접 띄워 숫자가 제대로 읽혔는지 즉시 확인!
      const sample = rows.find(x => (x.new_qty + x.used_qty) > 0) || rows[0];
      alert('성공! 총 ' + rows.length + '종 반영됨\n(확인 예시: ' + sample.option_value + ' → 신품 ' + sample.new_qty + '개, 탈거 ' + sample.used_qty + '개)');
      onDone();
    } catch (err) { alert('품명 엑셀 오류: ' + err.message); }
  };
  reader.readAsArrayBuffer(file);
}


export function exportStockAuditExcel(options, histories, startDate, endDate) {
  const partItems = (options || []).filter(o => o.option_type === 'part');
  const partMap = new Map(partItems.map(p => [p.option_value.trim(), p]));

  const filteredHist = (histories || []).filter(h => {
    const d = h.event_date || '';
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  });

  const usageMap = new Map();
  const detailRows = [];
  const regRegex = /([^,]+?)\s*\[(신품|탈거품)\]\s*(\d+)\s*개/g;

  filteredHist.forEach(h => {
    if (!h.replaced_parts) return;
    let leftover = h.replaced_parts;
    let m;

    // 1. 정규 등록 부품([신품]/[탈거품]) 추출
    while ((m = regRegex.exec(h.replaced_parts)) !== null) {
      const name = m[1].trim();
      const pType = m[2];
      const qty = parseInt(m[3], 10) || 0;
      const prev = usageMap.get(name) || { usedNew: 0, usedOld: 0, manualQty: 0, isManual: !partMap.has(name) };
      if (pType === '신품') prev.usedNew += qty;
      else prev.usedOld += qty;
      usageMap.set(name, prev);

      detailRows.push({
        '사용일자': h.event_date || '',
        '현장명': h.site_name || '',
        '구역/호기': h.unit_name || '-',
        '품명 (모델명)': name,
        '구분': pType,
        '사용수량': qty
      });
      leftover = leftover.replace(m[0], '');
    }

    // 2. 기타 수동 입력 자재 추출 (예: '특수팬 2개' 또는 '볼트류')
    const manualChunks = leftover.split(',').map(s => s.trim()).filter(Boolean);
    manualChunks.forEach(chunk => {
      const qtyMatch = chunk.match(/^(.*?)\s*(\d+)\s*개$/);
      const mName = qtyMatch ? qtyMatch[1].trim() : chunk;
      const mQty = qtyMatch ? (parseInt(qtyMatch[2], 10) || 1) : 1;
      const key = '[수동입력] ' + mName;

      const prev = usageMap.get(key) || { usedNew: 0, usedOld: 0, manualQty: 0, isManual: true };
      prev.manualQty += mQty;
      usageMap.set(key, prev);

      detailRows.push({
        '사용일자': h.event_date || '',
        '현장명': h.site_name || '',
        '구역/호기': h.unit_name || '-',
        '품명 (모델명)': key,
        '구분': '수동입력(미등록)',
        '사용수량': mQty
      });
    });
  });

  if (usageMap.size === 0) {
    return alert('선택한 기간 내에 사용된 부품 이력이 없습니다.');
  }

  // 해당 기간에 실제로 사용된 품목만 요약 시트로 생성
  const summaryRows = Array.from(usageMap.entries()).map(([name, u]) => {
    const dbPart = partMap.get(name);
    if (!dbPart || u.isManual) {
      return {
        '품명 (모델명)': name,
        '기간 전 총재고': '미등록',
        '신품 사용량': 0,
        '탈거품 사용량': 0,
        '총 사용량': u.manualQty + u.usedNew + u.usedOld,
        '현재 신품재고': '미등록',
        '현재 탈거품재고': '미등록',
        '현재 총재고': '미등록'
      };
    }
    const curNew = dbPart.new_qty ?? 0;
    const curOld = dbPart.used_qty ?? 0;
    const curTotal = curNew + curOld;
    const totalUsed = u.usedNew + u.usedOld;
    return {
      '품명 (모델명)': name,
      '기간 전 총재고': curTotal + totalUsed,
      '신품 사용량': u.usedNew,
      '탈거품 사용량': u.usedOld,
      '총 사용량': totalUsed,
      '현재 신품재고': curNew,
      '현재 탈거품재고': curOld,
      '현재 총재고': curTotal
    };
  });

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  const wsDetail = XLSX.utils.json_to_sheet(detailRows);
  applyAutoColWidth(wsSummary, summaryRows);
  applyAutoColWidth(wsDetail, detailRows);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsSummary, '기간내 사용품목 실사');
  XLSX.utils.book_append_sheet(wb, wsDetail, '자재 사용 상세내역');

  const label = (startDate || endDate) ? (startDate || '처음') + '_' + (endDate || '현재') : new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, '월말_재고실사_사용품목_' + label + '.xlsx');
}
