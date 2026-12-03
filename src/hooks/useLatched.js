import { useState } from 'react';

// Remembers the last non-null value so a closing modal keeps its content while
// its exit animation plays.
export function useLatched(value) {
  const [last, setLast] = useState(value);
  if (value && value !== last) setLast(value);
  return value || last;
}
