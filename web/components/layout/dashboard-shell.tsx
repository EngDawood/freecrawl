'use client';

import { Button } from '@freecrawl/ui/components/ui/button';
import { useMediaQuery } from '@freecrawl/ui/hooks/use-media-query';
import { cn } from '@freecrawl/ui/lib/utils';
import {
  IconBrandGithub,
  IconLayoutSidebar,
  IconLogout,
  IconMoon,
} from '@tabler/icons-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { useIsHydrated } from '@/hooks/use-hydrated';
import { brandName } from '@/lib/brand';
import { NAVIGATION } from '@/lib/navigation-config';
import { siteConfig } from '@/lib/site-config';
import { logout } from '@/query/session.client';

const LOGO = 'font-semibold text-base tracking-tighter';
const ROW =
  'flex h-8 w-full items-center gap-2 overflow-hidden whitespace-nowrap rounded-md p-2 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring max-md:h-11 [&>svg]:size-4 [&>svg]:shrink-0';

/**
 * The frame of every page: a sidebar beside an inset panel. The button in the
 * header narrows the sidebar to its icons; on a phone it opens the menu.
 */
export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isPhone = useMediaQuery('(max-width: 767px)');
  const isHydrated = useIsHydrated();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  /** Hides text of the narrow sidebar, but never of the phone's menu. */
  const text = cn(collapsed && 'md:hidden');

  return (
    <div className="flex min-h-svh w-full bg-sidebar max-md:flex-col">
      <aside
        className={cn(
          'flex shrink-0 flex-col bg-sidebar transition-[width] duration-200 ease-in-out md:sticky md:top-0 md:h-svh',
          'max-md:fixed max-md:inset-x-0 max-md:top-16 max-md:bottom-0 max-md:z-40 max-md:overflow-y-auto',
          collapsed ? 'md:w-16' : 'md:w-64',
          !menuOpen && 'max-md:hidden',
        )}
        id="sidebar"
      >
        <div className="flex h-18 shrink-0 items-center border-b p-2 max-md:hidden">
          <Link className={cn(LOGO, 'p-1.5', text)} href="/app">
            {brandName}
          </Link>
        </div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto pt-2">
          {NAVIGATION.map(({ title, items }) => (
            <div className="p-2" key={title}>
              <h2
                className={cn(
                  'p-2 font-medium text-foreground/70 text-xs',
                  text,
                )}
              >
                {title}
              </h2>
              <ul className="grid gap-1">
                {items.map((item) => (
                  <li key={item.url}>
                    <Link
                      aria-current={pathname === item.url ? 'page' : undefined}
                      aria-label={item.title}
                      className={cn(
                        ROW,
                        collapsed && 'md:justify-center',
                        pathname === item.url && 'bg-accent font-medium',
                      )}
                      href={item.url}
                      onClick={() => setMenuOpen(false)}
                      title={collapsed ? item.title : undefined}
                    >
                      <item.icon aria-hidden="true" />
                      <span className={text}>{item.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t p-2">
          <button
            aria-label="Log out"
            className={cn(ROW, collapsed && 'md:justify-center')}
            onClick={() =>
              logout().catch(() => toast.error('Could not log out. Try again.'))
            }
            type="button"
          >
            <IconLogout aria-hidden="true" />
            <span className={text}>Log out</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-background md:m-2 md:ml-0 md:overflow-clip md:rounded-xl md:shadow-sm">
        <SiteHeader
          expanded={isPhone ? menuOpen : !collapsed}
          onToggle={() =>
            isPhone ? setMenuOpen(!menuOpen) : setCollapsed(!collapsed)
          }
        />
        {/* The static build knows neither the URL's query nor the data. */}
        {isHydrated && children}
      </div>
    </div>
  );
}

function SiteHeader({
  expanded,
  onToggle,
}: {
  expanded: boolean;
  onToggle: () => void;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const icon = 'size-9 text-muted-foreground md:size-8';
  return (
    <header className="z-50 flex h-16 shrink-0 items-center gap-2 border-b bg-background px-4 max-md:sticky max-md:top-0">
      <Button
        aria-controls="sidebar"
        aria-expanded={expanded}
        aria-label="Toggle sidebar"
        className={icon}
        onClick={onToggle}
        size="icon"
        variant="ghost"
      >
        <IconLayoutSidebar className="size-[18px]" />
      </Button>
      <span className={cn(LOGO, 'md:hidden')}>{brandName}</span>
      <div className="ms-auto flex items-center gap-1">
        <Button
          aria-label="Toggle theme"
          className={icon}
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          size="icon"
          variant="ghost"
        >
          <IconMoon className="size-[18px]" />
        </Button>
        <span className="mx-1 h-4 w-px bg-border" />
        <Button asChild className={icon} size="icon" variant="ghost">
          <a
            aria-label="GitHub"
            href={siteConfig.links.github}
            rel="noopener noreferrer"
            target="_blank"
          >
            <IconBrandGithub className="size-[18px]" />
          </a>
        </Button>
      </div>
    </header>
  );
}
