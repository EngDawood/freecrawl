import type { Icon } from '@tabler/icons-react';
import { IconDashboard, IconKey, IconLogs } from '@tabler/icons-react';
import { BASE_APP_PATH } from '@/config';

export const getAppRoute = (path?: string) => {
  const root = BASE_APP_PATH.startsWith('/')
    ? BASE_APP_PATH
    : `/${BASE_APP_PATH}`;

  if (!path) {
    return root;
  }

  if (path === root) {
    return root;
  }

  const destination = path.startsWith('/') ? path : `/${path}`;

  return `${root}${destination}`.replace(/\/$/, '');
};

export interface NavigationItem {
  label?: string;
  title: string;
  url: string;
  icon?: Icon;
  isExternal?: boolean;
}

export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    label: 'Playground',
    title: 'Home',
    url: getAppRoute(BASE_APP_PATH),
    icon: IconDashboard,
  },
  {
    title: 'Logs',
    url: getAppRoute('/logs'),
    icon: IconLogs,
  },
  {
    title: 'API Keys',
    url: getAppRoute('/api-keys'),
    icon: IconKey,
  },
];
