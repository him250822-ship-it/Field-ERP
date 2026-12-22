'use client';
import React from 'react';

// 주소나 현장명에서 6개 권역을 자동 판별하는 함수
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
    { name: '수도권', top: '23%', left: '34%' },
    { name: '강원권', top: '20%', left: '63%' },
    { name: '충청권', top: '43%', left: '38%' },
    { name: '경상권', top: '53%', left: '68%' },
    { name: '전라권', top: '67%', left: '35%' },
    { name: '제주권', top: '90%', left: '33%' }
  ];

  const counts = {};
  zones.forEach(z => { counts[z.name] = 0; });
  sites.forEach(s => {
    const z = getRegionZone(s);
    if (counts[z] !== undefined) counts[z]++;
  });

  return React.createElement('div', { className: 'bg-white p-4 rounded-xl border shadow-sm space-y-3' },
    React.createElement('div', { className: 'flex justify-between items-center' },
      React.createElement('h2', { className: 'font-bold text-sm text-slate-800' }, '권역별 사이트 설치 현황'),
      selectedZone !== '전체' && React.createElement('button', {
        type: 'button', onClick: () => onSelectZone('전체'),
        className: 'text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-bold'
      }, '전체보기 (' + sites.length + '곳)')
    ),
    React.createElement('div', { className: 'relative w-full max-w-[320px] mx-auto select-none' },
      React.createElement('svg', { viewBox: '0 0 300 380', className: 'w-full h-auto drop-shadow' },
        // 수도권
        React.createElement('path', {
          d: 'M75,45 L125,35 L140,85 L115,115 L75,105 L65,70 Z',
          onClick: () => onSelectZone(selectedZone === '수도권' ? '전체' : '수도권'),
          className: 'cursor-pointer transition-colors ' + (selectedZone === '수도권' ? 'fill-blue-600' : 'fill-slate-200 hover:fill-blue-200'),
          stroke: '#fff', strokeWidth: '2'
        }),
        // 강원권
        React.createElement('path', {
          d: 'M125,35 L205,25 L235,115 L165,120 L140,85 Z',
          onClick: () => onSelectZone(selectedZone === '강원권' ? '전체' : '강원권'),
          className: 'cursor-pointer transition-colors ' + (selectedZone === '강원권' ? 'fill-blue-600' : 'fill-slate-200 hover:fill-blue-200'),
          stroke: '#fff', strokeWidth: '2'
        }),
        // 충청권
        React.createElement('path', {
          d: 'M65,115 L155,115 L165,175 L95,185 L55,155 Z',
          onClick: () => onSelectZone(selectedZone === '충청권' ? '전체' : '충청권'),
          className: 'cursor-pointer transition-colors ' + (selectedZone === '충청권' ? 'fill-blue-600' : 'fill-slate-200 hover:fill-blue-200'),
          stroke: '#fff', strokeWidth: '2'
        }),
        // 경상권
        React.createElement('path', {
          d: 'M155,120 L235,115 L245,245 L175,260 L155,180 Z',
          onClick: () => onSelectZone(selectedZone === '경상권' ? '전체' : '경상권'),
          className: 'cursor-pointer transition-colors ' + (selectedZone === '경상권' ? 'fill-blue-600' : 'fill-slate-200 hover:fill-blue-200'),
          stroke: '#fff', strokeWidth: '2'
        }),
        // 전라권
        React.createElement('path', {
          d: 'M75,185 L155,180 L175,260 L115,295 L60,265 Z',
          onClick: () => onSelectZone(selectedZone === '전라권' ? '전체' : '전라권'),
          className: 'cursor-pointer transition-colors ' + (selectedZone === '전라권' ? 'fill-blue-600' : 'fill-slate-200 hover:fill-blue-200'),
          stroke: '#fff', strokeWidth: '2'
        }),
        // 제주권
        React.createElement('ellipse', {
          cx: '100', cy: '345', rx: '28', ry: '14',
          onClick: () => onSelectZone(selectedZone === '제주권' ? '전체' : '제주권'),
          className: 'cursor-pointer transition-colors ' + (selectedZone === '제주권' ? 'fill-blue-600' : 'fill-slate-200 hover:fill-blue-200'),
          stroke: '#fff', strokeWidth: '2'
        })
      ),
      zones.map(z => React.createElement('button', {
        key: z.name, type: 'button',
        onClick: () => onSelectZone(selectedZone === z.name ? '전체' : z.name),
        style: { top: z.top, left: z.left, transform: 'translate(-50%, -50%)' },
        className: 'absolute px-2 py-0.5 rounded-full text-[11px] font-bold shadow-sm whitespace-nowrap ' +
          (selectedZone === z.name ? 'bg-blue-800 text-white' : 'bg-white/90 text-slate-800 border')
      }, z.name + ' : ' + counts[z.name]))
    ),
    React.createElement('p', { className: 'text-[11px] text-center text-slate-400' }, '지도에서 권역을 누르면 해당 지역 현장만 아래에 표시됩니다.')
  );
}
