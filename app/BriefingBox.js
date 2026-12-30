'use client';
import React from 'react';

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

export default function BriefingBox({ keyword, filteredHistories, options, onSelectHist }) {
  const q = (keyword || '').trim();
  if (!q || !filteredHistories || filteredHistories.length === 0) return null;

  const siteCounts = {};
  filteredHistories.forEach(h => {
    const s = h.site_name || '미상';
    siteCounts[s] = (siteCounts[s] || 0) + 1;
  });
  const topSites = Object.entries(siteCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  // 1. 과거 이력 최다 교체 기록 (자유 텍스트 포함)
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

  // 2. 현재 창고 보유 연관 자재 매칭 (한/영 동의어 자동 확장)
  const partItems = (options || []).filter(o => o.option_type === 'part');
  const lowerQ = q.toLowerCase();
  const searchTerms = SYNONYMS[lowerQ] || [lowerQ];

  const matchedStockParts = partItems.filter(p => {
    const pName = (p.option_value || '').toLowerCase();
    return searchTerms.some(term => pName.includes(term));
  }).sort((a, b) => ((b.new_qty || 0) + (b.used_qty || 0)) - ((a.new_qty || 0) + (a.used_qty || 0)))
    .slice(0, 4);

  const actionFreq = ACTION_PATTERNS.map(pat => {
    const cnt = filteredHistories.filter(h => (h.action_detail || '').includes(pat)).length;
    return { pat, cnt };
  }).filter(x => x.cnt > 0).sort((a, b) => b.cnt - a.cnt).slice(0, 4);

  const recentTwo = filteredHistories.slice(0, 2);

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
      React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 space-y-1' },
        React.createElement('p', { className: 'font-bold text-emerald-800' }, '📦 현재 창고 보유 연관 자재 (실시간 재고)'),
        matchedStockParts.length === 0
          ? React.createElement('p', { className: 'text-slate-400' }, '일치하는 창고 등록 부품 없음')
          : matchedStockParts.map(p => React.createElement('p', { key: p.id, className: 'text-slate-700 font-medium truncate' },
              '• ' + p.option_value + ' [신품:' + (p.new_qty ?? 0) + ' / 탈거:' + (p.used_qty ?? 0) + ']'
            ))
      )
    ),
    actionFreq.length > 0 && React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 text-xs space-y-1' },
      React.createElement('p', { className: 'font-bold text-blue-800' }, '✅ 현장 권장 점검 및 조치 키워드'),
      React.createElement('div', { className: 'flex flex-wrap gap-1.5 pt-0.5' },
        actionFreq.map(a => React.createElement('span', { key: a.pat, className: 'bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-md font-bold' }, a.pat + ' (' + a.cnt + '회)'))
      )
    ),
    React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 text-xs space-y-1.5' },
      React.createElement('p', { className: 'font-bold text-slate-700' }, '🕒 최근 해결 사례 (클릭 시 상세보기)'),
      recentTwo.map((h, i) => React.createElement('div', {
        key: h.id || i, onClick: () => onSelectHist(h),
        className: 'p-2 rounded-lg bg-slate-50 hover:bg-indigo-50 cursor-pointer border border-slate-200 truncate'
      },
        React.createElement('span', { className: 'font-bold text-blue-700 mr-1.5' }, '[' + h.event_date + ' ' + h.site_name + ']'),
        React.createElement('span', { className: 'text-slate-700' }, (h.action_detail || '').replace(/\r?\n/g, ' '))
      ))
    )
  );
}
