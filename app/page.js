'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';
import {
  Building2, ClipboardList, PlusCircle, Upload, Search,
  MapPin, Wrench, Users, CheckCircle2, Plus, Trash2
} from 'lucide-react';

// ▼▼▼ 아래 두 줄의 따옴표 안에 아까 메모해 둔 수파베이스 열쇠 2개를 넣으세요! ▼▼▼
const SUPABASE_URL = 'https://pmkimrndcdqedrbsslie.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_26J9e5IxlBEX1mUe2arwCg_n7-KCpow';
// ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export default function FieldERP() {
  const [activeTab, setActiveTab] = useState('register'); // register | sites | histories | upload
  const [sites, setSites] = useState([]);
  const [histories, setHistories] = useState([]);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  // 이력 등록 폼 상태 (손그림 설계도 반영)
  const [eventDate, setEventDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSite, setSelectedSite] = useState('');
  const [autoModel, setAutoModel] = useState('');
  const [autoAddress, setAutoAddress] = useState('');
  const [selectedAttendees, setSelectedAttendees] = useState([]);
  const [newAttendee, setNewAttendee] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [replacedParts, setReplacedParts] = useState('');
  const [actionDetail, setActionDetail] = useState('');

  // 신규 현장 등록 상태
  const [showSiteModal, setShowSiteModal] = useState(false);
  const [newSite, setNewSite] = useState({
    site_name: '', region: '', address: '', model: '', service_type: '무상', replacement_status: '정상가동', note: ''
  });

  // 필터 & 검색 상태
  const [searchTerm, setSearchTerm] = useState('');
  const [filterService, setFilterService] = useState('전체');
  const [selectedSiteDetail, setSelectedSiteDetail] = useState(null);

  useEffect(() => {
    fetchAllData();
  }, []);

  async function fetchAllData() {
    setLoading(true);
    const [sRes, hRes, oRes] = await Promise.all([
      supabase.from('sites').select('*').order('site_name'),
      supabase.from('histories').select('*').order('event_date', { ascending: false }),
      supabase.from('master_options').select('*')
    ]);
    if (sRes.data) setSites(sRes.data);
    if (hRes.data) setHistories(hRes.data);
    if (oRes.data) setOptions(oRes.data);
    setLoading(false);
  }

  // 현장명 선택 시 주소/모델 자동 입력
  function handleSiteChange(siteName) {
    setSelectedSite(siteName);
    const found = sites.find(s => s.site_name === siteName);
    if (found) {
      setAutoModel(found.model || '');
      setAutoAddress(found.address || '');
    } else {
      setAutoModel('');
      setAutoAddress('');
    }
  }

  // 출장자 다중 선택 토글
  function toggleAttendee(name) {
    setSelectedAttendees(prev =>
      prev.includes(name) ? prev.filter(item => item !== name) : [...prev, name]
    );
  }

  // 기준정보(출장자/카테고리) 실시간 추가
  async function handleAddOption(type, value, clearFn) {
    if (!value.trim()) return;
    const { error } = await supabase.from('master_options').insert([{ option_type: type, option_value: value.trim() }]);
    if (!error) {
      clearFn('');
      fetchAllData();
    } else {
      alert('이미 등록된 항목이거나 추가 중 오류가 발생했습니다.');
    }
  }

  // 출장 및 고장이력 저장
  async function handleSaveHistory(e) {
    e.preventDefault();
    if (!selectedSite) return alert('현장명을 선택해주세요.');
    const payload = {
      event_date: eventDate,
      site_name: selectedSite,
      model: autoModel,
      address: autoAddress,
      attendees: selectedAttendees,
      headcount: selectedAttendees.length,
      category: selectedCategory,
      replaced_parts: replacedParts,
      action_detail: actionDetail
    };
    const { error } = await supabase.from('histories').insert([payload]);
    if (!error) {
      alert('이력이 성공적으로 저장되었습니다!');
      setSelectedAttendees([]);
      setReplacedParts('');
      setActionDetail('');
      fetchAllData();
      setActiveTab('histories');
    } else {
      alert('저장 실패: ' + error.message);
    }
  }

  // 신규 현장 저장
  async function handleSaveSite(e) {
    e.preventDefault();
    if (!newSite.site_name.trim()) return alert('현장명을 입력해주세요.');
    const { error } = await supabase.from('sites').insert([newSite]);
    if (!error) {
      alert('신규 현장이 등록되었습니다!');
      setNewSite({ site_name: '', region: '', address: '', model: '', service_type: '무상', replacement_status: '정상가동', note: '' });
      setShowSiteModal(false);
      fetchAllData();
    } else {
      alert('현장 등록 실패: ' + error.message);
    }
  }

  // 기존 엑셀 파일 일괄 업로드 처리
  async function handleExcelUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws);

        const siteMap = new Map();
        const historyList = [];

        rows.forEach(row => {
          const sName = String(row['현장명'] || '').trim();
          if (!sName) return;
          const model = String(row['제품 모델'] || row['제품모델'] || '').trim();
          const service = String(row['서비스 유형'] || row['서비스유형'] || '무상').trim();

          if (!siteMap.has(sName)) {
            siteMap.set(sName, {
              site_name: sName,
              model: model,
              service_type: service,
              region: sName.split('_')[0] || '',
              replacement_status: '정상가동'
            });
          }

          let rawDate = row['날짜'] || row['발생일자'] || new Date().toISOString().split('T')[0];
          if (typeof rawDate === 'number') {
            const d = new Date((rawDate - 25569) * 86400 * 1000);
            rawDate = d.toISOString().split('T')[0];
          } else {
            rawDate = String(rawDate).replace(/\./g, '-').trim();
            if (/^\d{2}-\d{2}-\d{2}$/.test(rawDate)) rawDate = '20' + rawDate;
          }

          const attStr = String(row['출장자'] || '');
          const attArr = attStr ? attStr.split(/[,/·\s]+/).map(s => s.trim()).filter(Boolean) : [];

          historyList.push({
            event_date: rawDate,
            site_name: sName,
            model: model,
            attendees: attArr,
            headcount: attArr.length,
            category: String(row['출장목적'] || row['고장카테고리'] || '').trim(),
            replaced_parts: String(row['비고'] || row['교체부품'] || '').trim(),
            action_detail: String(row['조치내용'] || '').trim()
          });
        });

        if (siteMap.size > 0) {
          await supabase.from('sites').upsert(Array.from(siteMap.values()), { onConflict: 'site_name' });
        }
        if (historyList.length > 0) {
          await supabase.from('histories').insert(historyList);
        }
        alert(`업로드 완료! 현장 ${siteMap.size}곳, 이력 ${historyList.length}건이 자동 반영되었습니다.`);
        fetchAllData();
        setActiveTab('histories');
      } catch (err) {
        alert('엑셀 처리 중 오류가 발생했습니다. 첫 줄 제목(날짜, 현장명, 제품 모델, 출장목적, 서비스 유형, 출장자, 비고, 조치내용)을 확인해주세요.');
      }
    };
    reader.readAsBinaryString(file);
  }

  const attendeeOptions = options.filter(o => o.option_type === 'attendee').map(o => o.option_value);
  const categoryOptions = options.filter(o => o.option_type === 'category').map(o => o.option_value);

  const filteredSites = sites.filter(s => {
    const matchSearch = s.site_name.toLowerCase().includes(searchTerm.toLowerCase()) || (s.region || '').includes(searchTerm);
    const matchService = filterService === '전체' || s.service_type === filterService;
    return matchSearch && matchService;
  });

  const filteredHistories = histories.filter(h =>
    h.site_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (h.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (h.action_detail || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen pb-20 max-w-4xl mx-auto">
      {/* 상단 헤더 */}
      <header className="bg-blue-700 text-white p-4 shadow-md sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Wrench className="w-5 h-5" /> 현장 및 고장이력 관리 ERP
          </h1>
          <span className="text-xs bg-blue-800 px-2.5 py-1 rounded-full">
            현장 {sites.length}곳 · 이력 {histories.length}건
          </span>
        </div>
      </header>

      {/* 상단 내비게이션 탭 */}
      <nav className="grid grid-cols-4 bg-white border-b sticky top-14 z-10 text-sm font-medium">
        <button onClick={() => setActiveTab('register')} className={`py-3 flex flex-col items-center gap-1 border-b-2 ${activeTab === 'register' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
          <PlusCircle className="w-4 h-4" /> 이력등록
        </button>
        <button onClick={() => setActiveTab('sites')} className={`py-3 flex flex-col items-center gap-1 border-b-2 ${activeTab === 'sites' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
          <Building2 className="w-4 h-4" /> 현장목록
        </button>
        <button onClick={() => setActiveTab('histories')} className={`py-3 flex flex-col items-center gap-1 border-b-2 ${activeTab === 'histories' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
          <ClipboardList className="w-4 h-4" /> 전체이력
        </button>
        <button onClick={() => setActiveTab('upload')} className={`py-3 flex flex-col items-center gap-1 border-b-2 ${activeTab === 'upload' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
          <Upload className="w-4 h-4" /> 엑셀업로드
        </button>
      </nav>

      <main className="p-4">
        {/* 1. 이력 등록 탭 (손그림 설계도 구현) */}
        {activeTab === 'register' && (
