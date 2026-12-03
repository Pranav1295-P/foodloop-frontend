import { useSyncExternalStore } from 'react';

export function useMediaQuery(query) {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', notify);
      return () => mq.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

// Desktop-only effects (cursor, tilt, magnetism) run for a real mouse only.
export const useFinePointer = () => useMediaQuery('(hover: hover) and (pointer: fine)');
