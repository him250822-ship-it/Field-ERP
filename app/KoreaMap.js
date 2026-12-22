'use client';
import React from 'react';

export function getRegionZone(site) {
  const text = ((site.address || '') + ' ' + (site.region || '') + ' ' + (site.site_name || '')).toLowerCase();
  if (/제주|서귀포/.test(text)) return '제주권';
  if (/강원|춘천|원주|강릉|동해|속초|삼척|홍천|횡성|영월|평창|정선|철원|화천|양구|인제|고성|양양/.test(text)) return '강원권';
  if (/충북|충남|충청|대전|세종|천안|청주|충주|제천|보령|아산|서산|논산|계룡|당진|공주|부여|서천|청양|홍성|예산|태안|음성|진천|괴산|단양|옥천|영동/.test(text)) return '충청권';
  if (/전북|전남|전라|광주|전주|군산|익산|정읍|남원|김제|완주|진안|무주|장수|임실|순창|고창|부안|목포|여수|순천|나주|광양|담양|곡성|구례|고흥|보성|화순|장흥|강진|해남|영암|무안|함평|영광|장성|완도|진도|신안/.test(text)) return '전라권';
  if (/경북|경남|경상|부산|대구|울산|포항|경주|김천|안동|구미|영주|영천|상주|문경|경산|창원|진주|통영|사천|김해|밀양|거제|양산|의령|함안|창녕|고성|남해|하동|산청|함양|거창|합천|울진|영덕|청송|영양|봉화|예천|성주|칠곡|고령|청도/.test(text)) return '경상권';
  if (/서울|인천|경기|수원|성남|고양|용인|부천|안산|안양|남양주|화성|평택|의정부|시흥|파주|광명|김포|군포|광주|이천|양주|오산|구리|안성|포천|의왕|하남|여주|양평|동두천|과천|가평|연천/.test(text)) return '수도권';
  return '미분류';
}

export default function KoreaMap({ sites, selectedZone, onSelectZone }) {
  const zones = [
    { name: '수도권', top: '24%', left: '34%' },
    { name: '강원권', top: '21%', left: '61%' },
    { name: '충청권', top: '44%', left: '37%' },
    { name: '경상권', top: '54%', left: '68%' },
    { name: '전라권', top: '69%', left: '33%' },
    { name: '제주권', top: '91%', left: '38%' }
  ];

  const counts = {};
  zones.forEach(z => { counts[z.name] = 0; });
  sites.forEach(s => {
    const z = getRegionZone(s);
    if (counts[z] !== undefined) counts[z]++;
  });

  const getFill = (zoneName) => selectedZone === zoneName ? '#1d4ed8' : '#e2e8f0';

  return React.createElement('div', { className: 'bg-gradient-to-b from-slate-50 to-slate-100 p-4 rounded-2xl border shadow-sm space-y-3' },
    React.createElement('div', { className: 'flex justify-between items-center bg-white/80 px-3 py-2 rounded-xl border' },
      React.createElement('h2', { className: 'font-bold text-sm text-slate-800' }, '상업용 사이트 설치 현황'),
      selectedZone !== '전체' && React.createElement('button', {
        type: 'button', onClick: () => onSelectZone('전체'),
        className: 'text-xs bg-blue-600 text-white px-2.5 py-1 rounded-lg font-bold shadow-sm'
      }, '전체보기 (' + sites.length + ')')
    ),
    React.createElement('div', { className: 'relative w-full max-w-[330px] mx-auto select-none py-1' },
      React.createElement('svg', { viewBox: '0 0 320 420', className: 'w-full h-auto', style: { filter: 'drop-shadow(3px 6px 4px rgba(15,23,42,0.28))' } },
        // 수도권 (강화도·경기만 해안선 반영)
        React.createElement('path', {
          d: 'M88,48 L112,38 L134,52 L142,84 L126,112 L94,116 L76,102 L68,86 L80,74 L74,62 Z',
          fill: getFill('수도권'), stroke: '#94a3b8', strokeWidth: '1.2',
          onClick: () => onSelectZone(selectedZone === '수도권' ? '전체' : '수도권'),
          className: 'cursor-pointer hover:opacity-85 transition-all'
        }),
        // 강원권 (동해안 굴곡 및 태백산맥 반영)
        React.createElement('path', {
          d: 'M112,38 L168,26 L202,38 L224,78 L244,118 L186,126 L154,118 L142,84 L134,52 Z',
          fill: getFill('강원권'), stroke: '#94a3b8', strokeWidth: '1.2',
          onClick: () => onSelectZone(selectedZone === '강원권' ? '전체' : '강원권'),
          className: 'cursor-pointer hover:opacity-85 transition-all'
        }),
        // 충청권 (태안반도·서해안 굴곡 반영)
        React.createElement('path', {
          d: 'M76,114 L126,112 L154,118 L166,144 L152,184 L112,188 L82,184 L64,164 L52,144 L66,130 Z',
          fill: getFill('충청권'), stroke: '#94a3b8', strokeWidth: '1.2',
          onClick: () => onSelectZone(selectedZone === '충청권' ? '전체' : '충청권'),
          className: 'cursor-pointer hover:opacity-85 transition-all'
        }),
        // 경상권 (포항 영일만·부산·남해안 리아스식 해안 반영)
        React.createElement('path', {
          d: 'M154,118 L244,118 L252,168 L262,192 L248,214 L254,234 L232,262 L198,274 L174,268 L158,232 L152,184 L166,144 Z',
          fill: getFill('경상권'), stroke: '#94a3b8', strokeWidth: '1.2',
          onClick: () => onSelectZone(selectedZone === '경상권' ? '전체' : '경상권'),
          className: 'cursor-pointer hover:opacity-85 transition-all'
        }),
        // 전라권 (변산반도·해남 땅끝·다도해 해안선 반영)
        React.createElement('path', {
          d: 'M82,184 L152,184 L158,232 L174,268 L152,292 L124,308 L92,318 L66,308 L58,282 L72,256 L62,232 L76,208 Z',
          fill: getFill('전라권'), stroke: '#94a3b8', strokeWidth: '1.2',
          onClick: () => onSelectZone(selectedZone === '전라권' ? '전체' : '전라권'),
          className: 'cursor-pointer hover:opacity-85 transition-all'
        }),
        // 제주권 (실제 타원형 한라산 섬 형태)
        React.createElement('path', {
          d: 'M78,376 Q106,364 134,376 Q138,390 106,394 Q74,390 78,376 Z',
          fill: getFill('제주권'), stroke: '#94a3b8', strokeWidth: '1.2',
          onClick: () => onSelectZone(selectedZone === '제주권' ? '전체' : '제주권'),
          className: 'cursor-pointer hover:opacity-85 transition-all'
        })
      ),
      zones.map(z => React.createElement('button', {
        key: z.name, type: 'button',
        onClick: () => onSelectZone(selectedZone === z.name ? '전체' : z.name),
        style: { top: z.top, left: z.left, transform: 'translate(-50%, -50%)' },
        className: 'absolute px-2.5 py-1 rounded-full text-xs font-extrabold shadow-md whitespace-nowrap transition-transform active:scale-95 ' +
          (selectedZone === z.name ? 'bg-blue-900 text-white ring-2 ring-white' : 'bg-white/95 text-slate-800 border border-slate-300')
      }, z.name + ' : ' + counts[z.name]))
    ),
    React.createElement('p', { className: 'text-[11px] text-center text-slate-500' }, '권역을 터치하면 해당 지역 현장 목록만 필터링됩니다.')
  );
}
