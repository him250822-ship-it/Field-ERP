'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';
import RegisterTab from './RegisterTab';
import SitesTab from './SitesTab';
import HistoriesTab from './HistoriesTab';
import PmsTab from './PmsTab';

export default function Home() {
  const [tab, setTab] = useState('register');
  const [sites, setSites] = useState([]);
  const [histories, setHistories] = useState([]);
  const [options, setOptions] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);

  const ADMIN_PW = '2059';

  async function loadAll() {
    const [s, h, o] = await Promise.all([
      supabase.from('sites').select('*').order('site_name'),
      supabase.from('histories').select('*').order('event_date', { ascending: false }),
      supabase.from('master_options').select('*')
    ]);
    if (s.data) setSites(s.data);
    if (h.data) setHistories(h.data);
    if (o.data) setOptions(o.data);
  }

  useEffect(() => { loadAll(); }, []);

  function toggleAdmin() {
    if (isAdmin) {
      setIsAdmin(false);
      alert('작업자 모드로 전환되었습니다.');
    } else {
      const pw = prompt('관리자 비밀번호를 입력하세요:');
      if (pw === ADMIN_PW) {
        setIsAdmin(true);
        alert('관리자 모드가 활성화되었습니다. (업로드 및 삭제 가능)');
      } else if (pw !== null) {
        alert('비밀번호가 일치하지 않습니다.');
      }
    }
  }

  const navItems = [
    { id: 'register', label: '이력등록' },
    { id: 'sites', label: '현장목록' },
    { id: 'histories', label: '전체이력' },
    { id: 'pms', label: 'PMS관리' },
    { id: 'upload', label: isAdmin ? '엑셀관리' : '엑셀내보내기' }
  ];

  return React.createElement('div', { className: 'min-h-screen pb-16 max-w-4xl mx-auto' },
    React.createElement('header', { className: 'bg-blue-700 text-white p-4 shadow sticky top-0 z-10 flex justify-between items-center gap-2' },
      React.createElement('div', null,
        React.createElement('h1', { className: 'text-base font-bold' }, '현장 및 고장이력 ERP'),
        React.createElement('p', { className: 'text-[11px] text-blue-200' }, '현장 ' + sites.length + '곳 · 이력 ' + histories.length + '건')
      ),
      React.createElement('button', {
        type: 'button', onClick: toggleAdmin,
        className: 'text-xs px-3 py-1.5 rounded-full font-bold ' + (isAdmin ? 'bg-amber-400 text-slate-900' : 'bg-blue-800 text-blue-100 border border-blue-500')
      }, isAdmin ? '🔓 관리자모드 ON' : '🔒 작업자모드')
    ),
    React.createElement('nav', { className: 'grid grid-cols-5 bg-white border-b sticky top-16 z-10 text-xs sm:text-sm font-medium' },
      navItems.map(item => React.createElement('button', {
        key: item.id, type: 'button', onClick: () => setTab(item.id),
        className: 'py-3 border-b-2 ' + (tab === item.id ? 'border-blue-600 text-blue-600 font-bold' : 'border-transparent text-slate-500')
      }, item.label))
    ),
    React.createElement('main', { className: 'p-4' },
      tab === 'register' && React.createElement(RegisterTab, { sites, options, onSaved: (move) => { loadAll(); if (move) setTab('histories'); }, isAdmin }),
      tab === 'sites' && React.createElement(SitesTab, { sites, histories, options, onRefresh: loadAll, isAdmin }),
      tab === 'pms' && React.createElement(PmsTab, { isAdmin }),
      (tab === 'histories' || tab === 'upload') && React.createElement(HistoriesTab, { mode: tab, histories, sites, options, onUploaded: () => { loadAll(); setTab('histories'); }, isAdmin })
    )
  );
}
