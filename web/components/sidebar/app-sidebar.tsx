'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarRail,
} from '@freecrawl/ui/components/ui/sidebar';
import type * as React from 'react';
import { NavMain } from '@/components/sidebar/nav-main';
import { NAVIGATION_ITEMS } from '@/lib/navigation-config';
import { FreecrawlLogo } from '../freecrawl-logo';

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props} className="overflow-x-hidden">
      <SidebarHeader className="flex h-16 shrink-0 items-center gap-2 border-b transition-[width,height] ease-in-out group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
        <SidebarMenu className="my-auto">
          <SidebarMenuButton
            asChild
            className="cursor-default hover:bg-transparent active:bg-transparent data-[slot=sidebar-menu-button]:p-1.5!"
          >
            <FreecrawlLogo className="text-base!" />
          </SidebarMenuButton>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="md:pt-2">
        <NavMain items={NAVIGATION_ITEMS} />
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
