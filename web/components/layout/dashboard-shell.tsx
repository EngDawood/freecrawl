'use client';

import { ScrollArea } from '@freecrawl/ui/components/ui/scroll-area';
import {
  SidebarInset,
  SidebarProvider,
} from '@freecrawl/ui/components/ui/sidebar';
import { cn } from '@freecrawl/ui/lib/utils';
import type { ReactNode } from 'react';
import { HeaderNavigationLayout } from '@/components/layout/header-navigation-layout';
import { DashboardLayoutSkeleton } from '@/components/playground/playground-skeleton';
import { AppSidebar } from '@/components/sidebar/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import { readCookie, useNavigationMode } from '@/hooks/use-navigation-mode';

/** Client-side version of Deepcrawl's cookie-driven dashboard layout. */
export function DashboardShell({ children }: { children: ReactNode }) {
  const navigationMode = useNavigationMode();

  if (!navigationMode) {
    return <DashboardLayoutSkeleton />;
  }

  const header = (
    <SiteHeader enableThemeToggle navigationMode={navigationMode} />
  );

  return (
    <SidebarProvider
      defaultOpen={readCookie('sidebar:state') === 'true'}
      defaultWidth={readCookie('sidebar:width')}
    >
      {navigationMode === 'sidebar' ? (
        <>
          <AppSidebar />
          <SidebarInset
            className={cn(
              '!overflow-hidden !shadow-none !max-h-svh border-none',
              /* desktop */
              'peer-data-[variant=inset]:max-h-[calc(100svh-theme(spacing.4))] peer-data-[variant=inset]:min-h-[calc(100svh-theme(spacing.4))]',
            )}
          >
            {header}
            <ScrollArea className="[&_[data-slot=scroll-area-viewport]>div]:block! relative flex min-h-0 flex-1 flex-col">
              {children}
            </ScrollArea>
          </SidebarInset>
        </>
      ) : (
        <HeaderNavigationLayout
          navigationMode={navigationMode}
          SiteHeaderSlot={header}
        >
          {children}
        </HeaderNavigationLayout>
      )}
    </SidebarProvider>
  );
}
