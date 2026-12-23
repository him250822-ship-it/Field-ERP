import { supabase } from './supabase';

export function extractPartTokens(rawText) {
  if (!rawText) return [];
  const tokens = [];
  const regex = /([^,]+?)\s*\[(신품|탈거품)\]\s*(\d+)\s*개/g;
  let m;
  while ((m = regex.exec(rawText)) !== null) {
    tokens.push({ raw: m[0].trim(), name: m[1].trim(), partType: m[2], qty: parseInt(m[3], 10) || 1 });
  }
  return tokens;
}

export function parseInitialParts(rawText, partItems) {
  if (!rawText) return { list: [], manual: '' };
  const tokens = extractPartTokens(rawText);
  const list = [];
  let leftover = rawText;
  for (const tk of tokens) {
    const found = partItems.find(p => p.option_value.trim() === tk.name);
    const baseNew = (found?.new_qty ?? 0) + (tk.partType === '신품' ? tk.qty : 0);
    const baseUsed = (found?.used_qty ?? 0) + (tk.partType === '탈거품' ? tk.qty : 0);
    list.push({ id: found?.id || null, name: tk.name, partType: tk.partType, qty: tk.qty, prevNew: baseNew, prevUsed: baseUsed, isRegistered: !!found });
    leftover = leftover.replace(tk.raw, '');
  }
  return { list, manual: leftover.split(',').map(s => s.trim()).filter(Boolean).join(', ') };
}

export async function restoreStockFromText(partsText, partItems) {
  const tokens = extractPartTokens(partsText);
  let restoredCount = 0;
  for (const tk of tokens) {
    let targetPart = partItems.find(p => p.option_value.trim() === tk.name);
    if (!targetPart) {
      const { data } = await supabase.from('master_options').select('*').eq('option_type', 'part').eq('option_value', tk.name).maybeSingle();
      targetPart = data;
    }
    if (targetPart && tk.qty > 0) {
      const { data: latest } = await supabase.from('master_options').select('*').eq('id', targetPart.id).single();
      if (latest) {
        const updateObj = tk.partType === '신품' ? { new_qty: (latest.new_qty || 0) + tk.qty } : { used_qty: (latest.used_qty || 0) + tk.qty };
        await supabase.from('master_options').update(updateObj).eq('id', latest.id);
        restoredCount++;
      }
    }
  }
  return restoredCount;
}
