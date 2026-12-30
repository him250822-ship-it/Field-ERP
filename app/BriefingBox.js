'use client';
import React from 'react';

const ACTION_PATTERNS = [
  '교체', '재체결', '리셋', '청소', '절연저항', '전원 재투입', '시운전', '파라미터', '점검', '수리', '납땜', '펌웨어', '배선'
];

export default function BriefingBox({ keyword, filteredHistories, options, onSelectHist }) {
  const q = (keyword || '').trim();
  if (!q || !filteredHistories || filteredHistories.length === 0) return null;

  // 1. 다발 현장 TOP 3 집계
  const siteCounts = {};
  filteredHistories.forEach(h => {
    const s = h.site_name || '미상';
    siteCounts[s] = (siteCounts[s] || 0) + 1;
  });
  const topSites = Object.entries(siteCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  // 2. 최다 교체 자재 TOP 3 및 현재 창고 재고 매칭
  const partItems = (options || []).filter(o => o.option_type === 'part');
  const partMap = new Map(partItems.map(p => [p.option_value.trim(), p]));
  const partUsage = {};
  const regRegex = /([^,]+?)\s*\[(신품|탈거품)\]\s*(\d+)\s*개/g;

  filteredHistories.forEach(h => {
    if (!h.replaced_parts) return;
    let m;
    while ((m = regRegex.exec(h.replaced_parts)) !== null) {
      const name = m[1].trim();
      const qty = parseInt(m[3], 10) || 1;
      partUsage[name] = (partUsage[name] || 0) + qty;
    }
  });
  const topParts = Object.entries(partUsage).sort((a, b) => b[1] - a[1]).slice(0, 3);

  // 3. 주요 조치 패턴 빈도 분석
  const actionFreq = ACTION_PATTERNS.map(pat => {
    const cnt = filteredHistories.filter(h => (h.action_detail || '').includes(pat)).length;
    return { pat, cnt };
  }).filter(x => x.cnt > 0).sort((a, b) => b.cnt - a.cnt).slice(0, 4);

  // 4. 최신 해결 사례 2건
  const recentTwo = filteredHistories.slice(0, 2);

  return React.createElement('div', { className: 'bg-gradient-to-br from-indigo-50 via-blue-50 to-white p-4 rounded-2xl border border-indigo-200 shadow-sm space-y-3' },
    React.createElement('div', { className: 'flex justify-between items-center border-b border-indigo-100 pb-2' },
      React.createElement('h3', { className: 'font-extrabold text-sm text-indigo-900' }, '📋 [' + q + '] 과거 이력 자동 조치 브리핑'),
      React.createElement('span', { className: 'text-xs font-extrabold bg-indigo-600 text-white px-2.5 py-0.5 rounded-full' }, '총 ' + filteredHistories.length + '건 분석')
    ),
    React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs' },
      React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 space-y-1' },
        React.createElement('p', { className: 'font-bold text-slate-700' }, '📍 주요 다발 현장 TOP 3'),
        React.createElement('p', { className: 'text-slate-600' }, topSites.map(([name, cnt]) => name + '(' + cnt + '건)').join(' · '))
      ),
      React.createElement('div', { className: 'bg-white p-3 rounded-xl border border-indigo-100 space-y-1' },
        React.createElement('p', { className: 'font-bold text-amber-800' }, '🔧 출장 전 지참 추천 자재 (현재 재고)'),
        topParts.length === 0
          ? React.createElement('p', { className: 'text-slate-400' }, '등록된 부품 교체 이력 없음')
          : topParts.map(([name, usedQty]) => {
              const dbP = partMap.get(name);
              const stockTxt = dbP ? ' [신품:' + (dbP.new_qty ?? 0) + ' / 탈거:' + (dbP.used_qty ?? 0) + ']' : '';
              return React.createElement('p', { key: name, className: 'text-slate-700 font-medium truncate' }, '• ' + name + ' (누적 ' + usedQty + '개)' + stockTxt);
            })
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
