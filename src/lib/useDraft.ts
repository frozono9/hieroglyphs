import { useCallback, useEffect, useState, type SetStateAction } from 'react';

const prefix = 'jeroglific_draft_';
function read(key: string) {
  if (!key) return '';
  try {
    const value = localStorage.getItem(prefix + key) ?? '';
    return /^[A-Z0-9ÑÇ]{0,100}$/.test(value) ? value : '';
  } catch { return ''; }
}

export const hasDraft = (key: string) => read(key).length > 0;

/** Per-board drafts survive a trip to the map, including a reload before the first guess. */
export function useDraft(key: string) {
  const [draft, setDraft] = useState(() => ({ key, value: read(key) }));
  if (draft.key !== key) setDraft({ key, value: read(key) });
  const update = useCallback((action: SetStateAction<string>) => {
    setDraft(old => {
      const value = old.key === key ? old.value : read(key);
      return { key, value: typeof action === 'function' ? action(value) : action };
    });
  }, [key]);
  useEffect(() => {
    if (!key || key !== draft.key) return;
    try {
      if (draft.value) localStorage.setItem(prefix + key, draft.value);
      else localStorage.removeItem(prefix + key);
    } catch { /* Drafts are optional. */ }
  }, [draft, key]);
  return [draft.key === key ? draft.value : '', update] as const;
}
