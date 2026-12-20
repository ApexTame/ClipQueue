import { useSyncExternalStore } from 'react';

export const routes = { '/': 'Home', '/queue': 'Queue', '/history': 'History' } as const;

export function navigate(path: string) {
  if (location.pathname === path) return;
  history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo(0, 0);
}

function subscribe(change: () => void) {
  window.addEventListener('popstate', change);
  return () => window.removeEventListener('popstate', change);
}

export function usePath() {
  const path = useSyncExternalStore(subscribe, () => location.pathname);
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}
