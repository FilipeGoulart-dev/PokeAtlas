import { getAtlasStorage } from '../atlasStorage.js';
import { useEffect, useState } from 'react';

// Estado persistido no localStorage com validação de tipo do valor salvo.

export function useSaved(key, initial, sanitize) {
  const [value, setValue] = useState(() => {
    try {
      const v = JSON.parse(getAtlasStorage().getItem(key));
      if (sanitize) return sanitize(v);
      return Array.isArray(initial)
        ? Array.isArray(v)
          ? v
          : initial
        : typeof v === typeof initial
          ? v
          : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      getAtlasStorage().setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue];
}
