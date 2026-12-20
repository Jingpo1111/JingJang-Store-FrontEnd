// Makes the phone's Back button close the screen on top instead of leaving the site.
// Each open screen owns one history entry. Changes made in the same tick are applied
// together, so swapping one screen for another (cart -> checkout) reuses its entry.
import { useEffect, useRef } from 'react';

const screens = [];
let depth = 0;          // history entries added on top of the page
let traveling = false;  // waiting for our own history.go() to finish
let scheduled = false;

// Entries left over from before a reload have no screen any more
if (window.history.state?.depth) window.history.replaceState(null, '');

function sync() {
  scheduled = false;
  if (traveling) return;
  if (screens.length < depth) {
    traveling = true;
    window.history.go(screens.length - depth);
    return;
  }
  // Stop the browser jumping the scroll position when a screen is closed
  window.history.scrollRestoration = screens.length ? 'manual' : 'auto';
  while (depth < screens.length) {
    depth += 1;
    window.history.pushState({ depth }, '');
  }
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  setTimeout(sync);
}

window.addEventListener('popstate', (e) => {
  depth = e.state?.depth || 0;
  if (traveling) traveling = false;
  else while (screens.length > depth) screens.pop().close();
  schedule();
});

export function useBackClose(open, close) {
  const latest = useRef(close);
  latest.current = close;

  useEffect(() => {
    if (!open) return undefined;
    const screen = { close: () => latest.current() };
    screens.push(screen);
    schedule();
    return () => {
      const index = screens.indexOf(screen);
      if (index >= 0) screens.splice(index, 1);
      schedule();
    };
  }, [open]);
}
