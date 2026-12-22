'use client';
import React, { useState } from 'react';
import { supabase } from './supabase';
import PartsPicker from './PartsPicker';
import UnitPicker from './UnitPicker';

export default function RegisterTab({ sites, options, onSaved }) {
  const [eventDate, setEventDate] = useState(new Date().toISOString().split('T')[0]);
  const [siteSearch, setSiteSearch] = useState('');
  const [selectedSite, setSelectedSite] = useState('');
  const [selectedUnits, setSelectedUnits] = useState([]);
  const [manualUnit, setManualUnit] = useState('');
  const [autoModel, setAutoModel] = useState('');
  const [autoAddress, setAutoAddress] = useState('');
  const [selectedAttendees, setSelectedAttendees] = useState([]);
  const [newAttendee, setNewAttendee] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [pickedParts, setPickedParts] = useState([]);
  const [manualParts, setManualParts] = useState('');
  const [actionDetail, setActionDetail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const attendeeOptions = options.filter(o => o.option_type === 'attendee').map(o => o.option_value);
  const categoryOptions = options.filter(o => o.option_type === 'category').map(o => o.option_value);
  const partItems = options.filter(o => o.option_type === 'part');
  const currentSiteObj = sites.find(s => s.site_name === selectedSite);

  const filteredSites = sites.filter(s =>
    s.site_name.toLowerCase().includes(siteSearch.toLowerCase()) || (s.address || '').toLowerCase().includes(siteSearch.toLowerCase())
  );

  function handleSiteChange(name) {
    setSelectedSite(name); setSelectedUnits([]); setManualUnit(''); setErrorMsg('');
    const found = sites.find(s => s.site_name === name);
    setAutoModel(found ? found.model || '' : '');
    setAutoAddress(found ? found.address || '' : '');
  }

  function handleSiteSearch(keyword) {
    setSiteSearch(keyword);
    const matches = sites.filter(s =>
      s.site_name.toLowerCase().includes(keyword.toLowerCase()) || (s.address || '').toLowerCase().includes(keyword.toLowerCase())
    );
    if (keyword.trim() !== '' && matches.length === 1) handleSiteChange(matches[0].site_name);
  }

  async function addOption(type, val, clear) {
    if (!val.trim()) return;
    const { error } = await supabase.from('master_options').insert([{ option_type: type, option_value: val.trim() }]);
    if (!error) { clear(''); onSaved(false); }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    const missing = [];
    if (!selectedSite) missing.push('• 현장명을 선택해주세요.');
    if (selectedAttendees.length === 0) missing.push('• 출장자를 1명 이상 선택해주세요.');
    if (!selectedCategory) missing.push('• 서비스건 / 고장 카테고리를 선택해주세요.');
    if (!actionDetail.trim()) missing.push('• 상세 조치내용을 작성해주세요.');

    if (missing.length > 0) {
      setErrorMsg(missing.join(' / '));
      return alert('필수 항목이 입력되지 않았습니다:\n' + missing.join('\n'));
    }

    const finalUnitText = [...selectedUnits, manualUnit.trim()].filter(Boolean).join(', ');
    const pickedText = pickedParts.map(p => p.name + ' [' + p.partType + '] ' + p.qty + '개').join(', ');
    const finalPartsText = [pickedText, manualParts.trim()].filter(Boolean).join(', ');

    const { error } = await supabase.from('histories').insert([{
      event_date: eventDate, site_name: selectedSite, unit_name: finalUnitText,
      model: autoModel, address: autoAddress, attendees: selectedAttendees, headcount: selectedAttendees.length,
      category: selectedCategory, replaced_parts: finalPartsText, action_detail: actionDetail.trim()
    }]);

    if (!error) {
      for (const item of pickedParts) {
        if (item.id && item.isRegistered) {
          const updateObj = item.partType === '신품'
            ? { new_qty: Math.max(0, item.prevNew - item.qty) }
            : { used_qty: Math.max(0, item.prevUsed - item.qty) };
          await supabase.from('master_options').update(updateObj).eq('id', item.id);
        }
      }
      alert('저장 및 ' + (pickedParts.length > 0 ? '신품/탈거품 재고 차감이 ' : '') + '완료되었습니다!');
      setSiteSearch(''); setSelectedUnits([]); setManualUnit(''); setSelectedAttendees([]); setSelectedCategory(''); setPickedParts([]); setManualParts(''); setActionDetail('');
      onSaved(true);
    } else alert('오류: ' + error.message);
  }

  const reqStar = React.createElement('span', { className: 'text-red-500 font-bold ml-0.5' }, '*');

  return React.createElement('form', { onSubmit: handleSubmit, noValidate: true, className: 'bg-white p-5 rounded-xl border space-y-4' },
    React.createElement('div', { className: 'flex justify-between items-center border-b pb-2' },
      React.createElement('h2', { className: 'font-bold text-base' }, '출장 및 고장이력 등록'),
      React.createElement('span', { className: 'text-[11px] text-red-500 font-semibold' }, '* 표시는 필수 입력 항목')
    ),
    React.createElement('div', null,
      React.createElement('p', { className: 'text-xs font-semibold text-slate-600 mb-1' }, '발생일자'),
      React.createElement('input', { type: 'date', value: eventDate, onChange: e => setEventDate(e.target.value), className: 'w-full border rounded-lg p-2.5 text-sm' })
    ),
    React.createElement('div', { className: 'space-y-1.5' },
      React.createElement('p', { className: 'text-xs font-semibold text-slate-600' }, '현장명 검색 및 선택 (' + filteredSites.length + '곳)', reqStar),
      React.createElement('input', {
        type: 'text', value: siteSearch, onChange: e => handleSiteSearch(e.target.value),
        placeholder: '🔍 현장명 또는 지역 입력...', className: 'w-full border border-blue-200 bg-blue-50/40 rounded-lg p-2.5 text-sm'
      }),
      React.createElement('select', { value: selectedSite, onChange: e => handleSiteChange(e.target.value), className: 'w-full border rounded-lg p-2.5 text-sm bg-white' },
        React.createElement('option', { value: '' }, '-- 검색된 현장 중 선택하세요 --'),
        filteredSites.map(s => React.createElement('option', { key: s.id, value: s.site_name }, `${s.site_name} (${s.service_type})`))
      )
    ),
    selectedSite && React.createElement(UnitPicker, {
      siteName: selectedSite, unitListText: currentSiteObj?.unit_list,
      selectedUnits, onChangeUnits: setSelectedUnits, manualUnit, onChangeManual: setManualUnit,
      onUnitSaved: () => onSaved(false)
    }),
    React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border' },
      React.createElement('input', { type: 'text', value: autoModel, onChange: e => setAutoModel(e.target.value), placeholder: '제품 모델', className: 'border rounded p-2 text-sm bg-white' }),
      React.createElement('input', { type: 'text', value: autoAddress, onChange: e => setAutoAddress(e.target.value), placeholder: '현장 주소', className: 'border rounded p-2 text-sm bg-white' })
    ),
    React.createElement('div', { className: 'space-y-2' },
      React.createElement('p', { className: 'text-xs font-semibold text-slate-600' }, `출장자 선택 (${selectedAttendees.length}명)`, reqStar),
      React.createElement('div', { className: 'flex flex-wrap gap-2' },
        attendeeOptions.map(n => React.createElement('button', {
          type: 'button', key: n, onClick: () => { setErrorMsg(''); setSelectedAttendees(p => p.includes(n) ? p.filter(i => i !== n) : [...p, n]); },
          className: `px-3 py-1.5 rounded-full text-xs border ${selectedAttendees.includes(n) ? 'bg-blue-600 text-white' : 'bg-white'}`
        }, n))
      ),
      React.createElement('div', { className: 'flex gap-2' },
        React.createElement('input', { type: 'text', value: newAttendee, onChange: e => setNewAttendee(e.target.value), placeholder: '새 출장자 이름 추가', className: 'border rounded-lg px-3 py-1.5 text-xs flex-1' }),
        React.createElement('button', { type: 'button', onClick: () => addOption('attendee', newAttendee, setNewAttendee), className: 'bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs' }, '+ 추가')
      )
    ),
    React.createElement('div', { className: 'space-y-2' },
      React.createElement('p', { className: 'text-xs font-semibold text-slate-600' }, '서비스건 / 고장 카테고리', reqStar),
      React.createElement('div', { className: 'flex flex-wrap gap-2' },
        categoryOptions.map(c => React.createElement('button', {
          type: 'button', key: c, onClick: () => { setErrorMsg(''); setSelectedCategory(c); },
          className: `px-3 py-1.5 rounded-lg text-xs border ${selectedCategory === c ? 'bg-indigo-600 text-white' : 'bg-white'}`
        }, c))
      ),
      React.createElement('div', { className: 'flex gap-2' },
        React.createElement('input', { type: 'text', value: newCategory, onChange: e => setNewCategory(e.target.value), placeholder: '새 고장 카테고리 추가', className: 'border rounded-lg px-3 py-1.5 text-xs flex-1' }),
        React.createElement('button', { type: 'button', onClick: () => addOption('category', newCategory, setNewCategory), className: 'bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs' }, '+ 추가')
      )
    ),
    React.createElement(PartsPicker, { partItems, selectedList: pickedParts, onChangeList: setPickedParts, manualText: manualParts, onChangeManual: setManualParts }),
    React.createElement('div', { className: 'space-y-1' },
      React.createElement('p', { className: 'text-xs font-semibold text-slate-600' }, '상세 조치내용', reqStar),
      React.createElement('textarea', { rows: 5, value: actionDetail, onChange: e => { setActionDetail(e.target.value); setErrorMsg(''); }, placeholder: '상세 조치내용을 입력하세요.', className: 'w-full border rounded-lg p-2.5 text-sm' })
    ),
    React.createElement('button', { type: 'submit', className: 'w-full bg-blue-600 text-white font-bold py-3 rounded-xl' }, '이력 저장하기'),
    errorMsg && React.createElement('p', { className: 'text-xs font-bold text-red-600 bg-red-50 border border-red-200 p-3 rounded-xl text-center' }, '⚠️ ' + errorMsg)
  );
}
