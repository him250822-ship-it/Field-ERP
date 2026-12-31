'use client';
import React, { useState, useEffect } from 'react';

const ACTION_PATTERNS = [
  '교체', '재체결', '리셋', '청소', '절연저항', '전원 재투입', '시운전', '파라미터', '점검', '수리', '납땜', '펌웨어', '배선'
];

const SYNONYMS = {
  '팬': ['fan', '팬', 'sanyo', 'ebm'],
  'fan': ['fan', '팬', 'sanyo', 'ebm'],
  '스택': ['stack', '스택', 'igbt'],
  'stack': ['stack', '스택', 'igbt'],
  'igbt': ['igbt', 'stack', '스택'],
  '보드': ['board', 'b/d', 'bd', '보드', 'pcb', 'ifg'],
  '차단기': ['mccb', 'acb', 'elcb', 'breaker', '차단기'],
  '통신': ['comm', 'rs485', 'can', 'lan', '통신', '케이블'],
  '퓨즈': ['fuse', '퓨즈']
};

const CO_PART_CANDIDATES = [
  { label: 'DC Fuse', keys: ['dc fuse', 'dc퓨즈', 'dc 퓨즈'] },
  { label: 'AC Fuse', keys: ['ac fuse', 'ac퓨즈', 'ac 퓨즈'] },
  { label: '퓨즈(Fuse)', keys: ['fuse', '퓨즈'] },
  { label: 'IGBT/스택', keys: ['igbt', 'stack', '스택'] },
  { label: '게이트 보드', keys: ['gate', '게이트'] },
  { label: '제어/통신 보드', keys: ['board', 'b/d', '보드', 'pcb', 'ifg'] },
  { label: '쿨링팬(Fan)', keys: ['fan', '팬'] },
  { label: '차단기(MCCB/ACB)', keys: ['mccb', 'acb', 'elcb', '차단기'] },
  { label: '마그네트/컨택터', keys: ['mc', 'contactor', '마그네트', '컨택터'] },
  { label: 'SMPS/파워', keys: ['smps', 'power', '파워'] },
  { label: '전류/온도 센서', keys: ['ct', 'sensor', '센서'] },
  { label: '통신/배선 케이블', keys: ['cable', '케이블', 'rs485', '하네스'] }
];

export default function BriefingBox({ keyword, filteredHistories, options, onSelectHist }) {
  const [page, setPage] = useState(1);
  const q = (keyword || '').trim();

  useEffect(() => { setPage(1); }, [q]);

  if (!q || !filteredHistories || filteredHistories.length === 0) return null;

  const siteCounts = {};
  filteredHistories.forEach(h => {
    const s = h.site_name || '미상';
    siteCounts[s] = (siteCounts[s] || 0) + 1;
  });
  const topSites = Object.entries(siteCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const partUsage = {};
  const regRegex = /^(.+?)\s*\[(신품|탈거품)\]\s*(\d+)\s*개$/;

  filteredHistories.forEach(h => {
    if (!h.replaced_parts) return;
    const chunks = h.replaced_parts.split(/[,/\n]+/).map(s => s.trim()).filter(Boolean);
    chunks.forEach(chunk => {
      if (chunk === '-' || chunk === '없음' || chunk === '해당없음') return;
      const mReg = chunk.match(regRegex);
      if (mReg) {
        const name = mReg[1].trim();
        const qty = parseInt(mReg[3], 10) || 1;
        if (!partUsage[name]) partUsage[name] = { count: 0, qty: 0 };
        partUsage[name].count += 1;
        partUsage[name].qty += qty;
        return;
      }
      const mFree = chunk.match(/^(.*?)\s*(\d+)\s*(개|ea|EA|set|SET|대|식)$/);
      const name = (mFree ? mFree[1] : chunk).trim();
      const qty = mFree ? (parseInt(mFree[2], 10) || 1) : 1;
      if (!name) return;
      if (!partUsage[name]) partUsage[name] = { count: 0, qty: 0 };
      partUsage[name].count += 1;
      partUsage[name].qty += qty;
    });
  });

  const topPastParts = Object.entries(partUsage)
    .sort((a, b) => (b[1].count - a[1].count) || (b[1].qty - a[1].qty))
    .slice(0, 3);

  const partItems = (options || []).filter(o => o.option_type === 'part');
  const lowerQ = q.toLowerCase();
  const searchTerms = SYNONYMS[lowerQ] || [lowerQ];

  const matchedStockParts = partItems.filter(p => {
    const pName = (p.option_value || '').toLowerCase();
    return searchTerms.some(term => pName.includes(term));
  }).sort((a, b) => ((b.new_qty || 0) + (b.used_qty || 0)) - ((a.new_qty || 0) + (a.used_qty || 0)))
    .slice(0, 3);

  // 과거 이력 본문 + 자재란에서 함께 언급된 연관 자재 추출
  const extraParts = CO_PART_CANDIDATES.map(cand => {
    if (cand.keys.some(k => lowerQ.includes(k) || k.includes(lowerQ))) return { label: cand.label, cnt: 0 };
    const cnt = filteredHistories.filter(h => {
      const fullTxt = ((h.replaced_parts || '') + ' ' + (h.action_detail || '')).toLowerCase();
      return cand.keys.some(k => fullTxt.includes(k));
    }).length;
    return { label: cand.label, cnt };
  }).filter(x => x.cnt > 0).sort((a, b) => b.cnt - a.cnt).slice(0, 4);

  const actionFreq = ACTION_PATTERNS.map(pat => {
    const cnt = filteredHistories.filter(h => (h.action_detail || '').includes(pat)).length;
    return { pat, cnt };
  }).filter(x => x.cnt > 0).sort((a, b) => b.cnt - a.cnt).slice(0, 4);

  const pageSize = 4;
  const totalPages = Math.ceil(filteredHistories.length / pageSize);
  const currentCases = filteredHistories.slice((page - 1) * pageSize, page * pageSize);

  return React.createElement('div', { className: 'bg-gradient-to-br from-indigo-50 via-blue-50 to-white p-4 rounded-2xl border border-indigo-200 shadow-sm space-y-3' },
    React.createElement('div', { className: 'flex justify-between items-center border-b border-indigo-100 pb-2' },
      React.createElement('h3', { className: 'font-extrabold text-sm text-indigo-900' }, '📋 [' + q + '] 과거 이력 자동 조치 브리핑'),
      React.createElement('span', { className: 'text-xs font-extrabold bg-indigo-600 text-white px-2.5 py-0.5 rounded-full' }, '총 ' + filteredHistories.length + '건 분석')
    ),
    React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 text-xs space-y-1' },
      React.createElement('p', { className: 'font-bold text-slate-700' }, '📍 주요 다발 현장 TOP 3'),
      React.createElement('p', { className: 'text-slate-600' }, topSites.map(([name, cnt]) => name + '(' + cnt + '건)').join(' · '))
    ),
    React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs' },
      React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 space-y-1' },
        React.createElement('p', { className: 'font-bold text-amber-800' }, '📜 과거 이력 최다 교체 기록'),
        topPastParts.length === 0
          ? React.createElement('p', { className: 'text-slate-400' }, '기록된 교체 자재 없음')
          : topPastParts.map(([name, stat]) => React.createElement('p', { key: name, className: 'text-slate-700 font-medium truncate' },
              '• ' + name + ' (' + stat.count + '회 / 총 ' + stat.qty + '개)'
            ))
      ),
      React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 space-y-1.5' },
        React.createElement('p', { className: 'font-bold text-emerald-800' }, '📦 현재 창고 보유 연관 자재 (실시간 재고)'),
        matchedStockParts.length === 0
          ? React.createElement('p', { className: 'text-slate-400' }, '일치하는 창고 등록 부품 없음')
          : matchedStockParts.map(p => React.createElement('p', { key: p.id, className: 'text-slate-700 font-medium truncate' },
              '• ' + p.option_value + ' [신품:' + (p.new_qty ?? 0) + ' / 탈거:' + (p.used_qty ?? 0) + ']'
            )),
        extraParts.length > 0 && React.createElement('p', { className: 'text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg mt-1' },
          '★ 이력 기반 추가 지참 추천: ' + extraParts.map(e => e.label + '(' + e.cnt + '회)').join(', ')
        )
      )
    ),
    actionFreq.length > 0 && React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 text-xs space-y-1' },
      React.createElement('p', { className: 'font-bold text-blue-800' }, '✅ 현장 권장 점검 및 조치 키워드'),
      React.createElement('div', { className: 'flex flex-wrap gap-1.5 pt-0.5' },
        actionFreq.map(a => React.createElement('span', { key: a.pat, className: 'bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-md font-bold' }, a.pat + ' (' + a.cnt + '회)'))
      )
    ),
    React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 text-xs space-y-2' },
      React.createElement('div', { className: 'flex justify-between items-center' },
        React.createElement('p', { className: 'font-bold text-slate-700' }, '🕒 조치 사례 목록 (' + page + ' / ' + totalPages + ' 페이지 · 클릭 시 상세보기)'),
        React.createElement('span', { className: 'text-[11px] text-slate-400' }, '최신순 4건씩 표시')
      ),
      React.createElement('div', { className: 'space-y-1.5' },
        currentCases.map((h, i) => React.createElement('div', {
          key: h.id || i, onClick: () => onSelectHist(h),
          className: 'p-2 rounded-lg bg-slate-50 hover:bg-indigo-50 cursor-pointer border border-slate-200 truncate'
        },
          React.createElement('span', { className: 'font-bold text-blue-700 mr-1.5' }, '[' + h.event_date + ' ' + h.site_name + ']'),
          React.createElement('span', { className: 'text-slate-700' }, (h.action_detail || '').replace(/\r?\n/g, ' '))
        ))
      ),
      totalPages > 1 && React.createElement('div', { className: 'flex flex-wrap justify-center gap-1 pt-1' },
        Array.from({ length: totalPages }, (_, idx) => idx + 1).map(num => React.createElement('button', {
          key: num, type: 'button', onClick: () => setPage(num),
          className: 'w-7 h-7 rounded-lg text-xs font-extrabold border transition-colors ' +
            (page === num ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-700 hover:bg-indigo-50')
        }, num))
      )
    )
  );
}
