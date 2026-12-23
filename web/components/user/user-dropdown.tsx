'use client';

import { GitHubIcon } from '@freecrawl/ui/components/icons/provider-icons';
import { ThemeGroupToggle } from '@freecrawl/ui/components/theme/toggle';
import { Button } from '@freecrawl/ui/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@freecrawl/ui/components/ui/dropdown-menu';
import { cn } from '@freecrawl/ui/lib/utils';
import { IconBook } from '@tabler/icons-react';
import { LogOut, Menu } from 'lucide-react';
import Link from 'next/link';
import type { NavigationMode } from '@/hooks/use-navigation-mode';
import { getAppRoute } from '@/lib/navigation-config';
import { DOCS_URL, siteConfig } from '@/lib/site-config';
import { logout } from '@/query/session.client';
import { LayoutViewToggle } from '../layout-toggle';

export function UserDropdown({
  navigationMode,
  enableLayoutViewToggle = true,
  className,
}: {
  navigationMode?: NavigationMode;
  enableLayoutViewToggle?: boolean;
  className?: string;
}) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label="Menu"
        className={cn(
          'flex size-fit items-center justify-center outline-none ring-0 ring-transparent',
          className,
        )}
      >
        <Menu className="size-4 text-muted-foreground transition-colors duration-200 ease-out data-[state=open]:text-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-(--radix-dropdown-menu-trigger-width) min-w-xs rounded-xl bg-background-subtle px-1.5 dark:text-muted-foreground"
        side="bottom"
        sideOffset={16}
      >
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href={getAppRoute()}>Playground & Dashboard</Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem
            asChild
            className="hover:bg-background dark:hover:bg-transparent dark:hover:text-muted-foreground"
          >
            <div className="flex w-full justify-between">
              <span>Theme</span>
              <ThemeGroupToggle />
            </div>
          </DropdownMenuItem>

          {navigationMode && enableLayoutViewToggle && (
            <DropdownMenuItem
              asChild
              className="hover:bg-transparent! dark:hover:bg-transparent dark:hover:text-muted-foreground"
            >
              <div className="flex w-full flex-col items-start">
                <span>Customize playground & dashboard layout</span>
                <LayoutViewToggle currentMode={navigationMode} />
              </div>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <a href={DOCS_URL} rel="noopener noreferrer" target="_blank">
          <DropdownMenuItem className="flex w-full items-center justify-between">
            Documentation
            <IconBook />
          </DropdownMenuItem>
        </a>

        <a
          href={siteConfig.links.github}
          rel="noopener noreferrer"
          target="_blank"
        >
          <DropdownMenuItem className="flex w-full items-center justify-between">
            Source Code
            <GitHubIcon />
          </DropdownMenuItem>
        </a>

        <DropdownMenuSeparator />
        <Button className="my-2 w-full" onClick={logout}>
          Log out
          <LogOut />
        </Button>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
