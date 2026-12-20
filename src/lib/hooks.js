import { useCallback, useEffect, useRef, useState } from 'react';

// Resend-button cooldown: returns [secondsLeft, start(seconds)].
export function useCooldown(initial = 0) {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return undefined;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return [left, setLeft];
}

export const cooldownStyle = (left) => (left > 0 ? { opacity: 0.6, cursor: 'not-allowed' } : undefined);

// A form message that can shake and/or clear itself.
export function useMessage() {
  const [message, setMessage] = useState({ text: '' });
  const timers = useRef([]);

  const show = useCallback((text, { shake = false, color, clearAfter } = {}) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setMessage({ text, shake, color });
    if (shake) timers.current.push(setTimeout(() => setMessage((m) => ({ ...m, shake: false })), 500));
    if (clearAfter) timers.current.push(setTimeout(() => setMessage({ text: '' }), clearAfter));
  }, []);

  return [message, show];
}

export function useScrollLock(locked) {
  useEffect(() => {
    if (!locked) return undefined;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [locked]);
}

// Keeps a modal displayed while its closing transition runs.
export function useModalTransition(open, duration) {
  const [shown, setShown] = useState(open);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (open) {
      setShown(true);
      const timer = setTimeout(() => setActive(true), 10);
      return () => clearTimeout(timer);
    }
    setActive(false);
    const timer = setTimeout(() => setShown(false), duration);
    return () => clearTimeout(timer);
  }, [open, duration]);

  return [shown, active];
}
