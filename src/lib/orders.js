import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE } from '../config';

const ONE_HOUR = 60 * 60 * 1000;

// The user's orders: cached for an hour, auto-refreshed while the profile is open.
export function useOrders(open) {
  const [orders, setOrders] = useState(null);
  const [failed, setFailed] = useState(false);
  const cache = useRef({ userId: null, time: 0, loading: false });

  const load = useCallback(async (force = false) => {
    const userId = localStorage.getItem('jj_userId');
    const c = cache.current;
    if (!userId || c.loading) return true;

    if (force || c.userId !== userId) {
      c.userId = userId;
      c.time = 0;
      setOrders(null);
    }
    if (c.time && Date.now() - c.time < ONE_HOUR) return true;

    c.loading = true;
    setFailed(false);
    try {
      const response = await fetch(`${API_BASE}/order/user/${encodeURIComponent(userId)}`);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error('Unexpected orders response');
      c.time = Date.now();
      setOrders([...data].reverse()); // newest first
      return true;
    } catch (error) {
      console.warn('Failed to load orders:', error);
      setFailed(true);
      return false;
    } finally {
      c.loading = false;
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    load();
    const timer = setInterval(() => load(true), ONE_HOUR);
    return () => clearInterval(timer);
  }, [open, load]);

  return { orders, failed, reload: () => load(true) };
}
