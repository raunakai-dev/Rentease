import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const CompareContext = createContext();
const STORAGE_KEY = 'rentease_compare_ids';
const MAX_COMPARE = 4;

export function CompareProvider({ children }) {
  const [compareIds, setCompareIds] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // ignore storage errors
    }
  }, [compareIds]);

  const toggleCompare = useCallback((id) => {
    if (!id) return { added: false, limitReached: false };
    let result = { added: false, limitReached: false };
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_COMPARE) {
        result = { added: false, limitReached: true };
        return prev;
      }
      result = { added: true, limitReached: false };
      return [...prev, id];
    });
    return result;
  }, []);

  const removeCompare = useCallback((id) => {
    setCompareIds((prev) => prev.filter((item) => item !== id));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
  }, []);

  const isCompared = useCallback((id) => compareIds.includes(id), [compareIds]);

  return (
    <CompareContext.Provider
      value={{
        compareIds,
        maxCompare: MAX_COMPARE,
        toggleCompare,
        removeCompare,
        clearCompare,
        isCompared,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export const useCompare = () => useContext(CompareContext);
