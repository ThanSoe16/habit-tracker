'use client';

import { useEffect, useState } from 'react';
import { getLocalDateString } from '@/utils/date-utils';

export function useWorkoutDate() {
  const [today, setToday] = useState(() => getLocalDateString());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      setToday(getLocalDateString(now));
      const midnight = new Date(now).setHours(24, 0, 0, 0);
      timer = setTimeout(refresh, midnight - now.getTime());
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return today;
}
