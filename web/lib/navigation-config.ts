import type { Icon } from '@tabler/icons-react';
import {
  IconAdjustmentsHorizontal,
  IconChartBar,
  IconKey,
  IconLogs,
  IconPlug,
  IconRoute,
  IconStack2,
  IconTerminal2,
} from '@tabler/icons-react';

export interface NavigationItem {
  title: string;
  url: string;
  icon: Icon;
}

export const NAVIGATION: { title: string; items: NavigationItem[] }[] = [
  {
    title: 'Dashboard',
    items: [
      { title: 'Usage', url: '/app', icon: IconChartBar },
      { title: 'API keys', url: '/app/api-keys', icon: IconKey },
      { title: 'MCP', url: '/app/mcp', icon: IconPlug },
      { title: 'API routes', url: '/app/routes', icon: IconRoute },
      { title: 'Sources', url: '/app/sources', icon: IconStack2 },
      {
        title: 'Settings',
        url: '/app/settings',
        icon: IconAdjustmentsHorizontal,
      },
    ],
  },
  {
    title: 'Tools',
    items: [
      { title: 'Playground', url: '/app/playground', icon: IconTerminal2 },
      { title: 'Logs', url: '/app/logs', icon: IconLogs },
    ],
  },
];
