import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toISODate } from '../domain/dates';

/** Today's date, refreshed when the app returns and shortly after midnight. */
export function useToday() {
  const [today, setToday] = useState(toISODate);
  useEffect(() => {
    const refresh = () => setToday(toISODate());
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    const timer = setInterval(refresh, 60_000);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, []);
  return today;
}
