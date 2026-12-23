import { useSyncExternalStore } from 'react';

export type NavigationMode = 'sidebar' | 'header';

const COOKIE_NAME = 'navigation:mode';
const CHANGE_EVENT = 'freecrawl:navigation-mode';

export function readCookie(name: string) {
  return document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

export function setNavigationMode(mode: NavigationMode) {
  // 7 days, like the sidebar state cookies.
  document.cookie = `${COOKIE_NAME}=${mode}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

/** Null until hydrated: the static HTML cannot know the visitor's cookie. */
export function useNavigationMode() {
  return useSyncExternalStore<NavigationMode | null>(
    subscribe,
    () => (readCookie(COOKIE_NAME) === 'sidebar' ? 'sidebar' : 'header'),
    () => null,
  );
}
