'use client';
import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';
import RegisterTab from './RegisterTab';
import SitesTab from './SitesTab';
import HistoriesTab from './HistoriesTab';

export default function Home() {
  const [tab, setTab] = useState('register');
  const [sites, setSites] = useState([]);
  const [histories, setHistories] = useState([]);
  const [options, setOptions] = useState([]);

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

  const navItems = [
    { id: 'register', label: '이력등록' },
    { id: 'sites', label: '현장목록' },
    { id: 'histories', label: '전체이력' },
    { id: 'upload', label: '엑셀업로드' }
  ];

  return React.createElement('div', { className: 'min-h-screen pb-16 max-w-4xl mx-auto' },
    React.createElement('header', { className: 'bg-blue-700 text-white p-4 shadow sticky top-0 z-10 flex justify-between items-center' },
      React.createElement('h1', { className: 'text-base font-bold' }, '현장 및 고장이력 관리 ERP'),
      React.createElement('span', { className: 'text-xs bg-blue-800 px-2.5 py-1 rounded-full' }, '현장 ' + sites.length + '곳 · 이력 ' + histories.length + '건')
    ),
    React.createElement('nav', { className: 'grid grid-cols-4 bg-white border-b sticky top-14 z-10 text-sm font-medium' },
      navItems.map(item => React.createElement('button', {
        key: item.id, type: 'button', onClick: () => setTab(item.id),
        className: 'py-3 border-b-2 ' + (tab === item.id ? 'border-blue-600 text-blue-600 font-bold' : 'border-transparent text-slate-500')
      }, item.label))
    ),
    React.createElement('main', { className: 'p-4' },
      tab === 'register' && React.createElement(RegisterTab, { sites, options, onSaved: (move) => { loadAll(); if (move) setTab('histories'); } }),
      tab === 'sites' && React.createElement(SitesTab, { sites, histories, onRefresh: loadAll }),
      (tab === 'histories' || tab === 'upload') && React.createElement(HistoriesTab, { mode: tab, histories, onUploaded: () => { loadAll(); setTab('histories'); } })
    )
  );
}
