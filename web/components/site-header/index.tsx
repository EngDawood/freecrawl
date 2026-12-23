'use client';

import { GitHubIcon } from '@freecrawl/ui/components/icons/provider-icons';
import { ThemeToggle } from '@freecrawl/ui/components/theme/toggle';
import { Button } from '@freecrawl/ui/components/ui/button';
import { Separator } from '@freecrawl/ui/components/ui/separator';
import { SidebarTrigger } from '@freecrawl/ui/components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@freecrawl/ui/components/ui/tooltip';
import { useMediaQuery } from '@freecrawl/ui/hooks/use-media-query';
import { cn } from '@freecrawl/ui/lib/utils';
import { IconBook } from '@tabler/icons-react';
import Link from 'next/link';
import type { NavigationMode } from '@/hooks/use-navigation-mode';
import { DOCS_URL, siteConfig } from '@/lib/site-config';
import { FreecrawlLogo } from '../freecrawl-logo';
import { LayoutToggle } from '../layout-toggle';
import { UserDropdown } from '../user/user-dropdown';

export interface SiteHeaderProps {
  className?: string;
  navigationMode: NavigationMode;
  enableThemeToggle?: boolean;
  enableTitle?: boolean;
  enableLayoutToggle?: boolean;
  enableDocsLink?: boolean;
  enableLayoutViewToggle?: boolean;
  enableGithubLink?: boolean;
  logoScale?: number;
  logoTransformY?: number;
  enableFeedbackLink?: boolean;
}

export function SiteHeader({
  className,
  navigationMode,
  enableTitle = true,
  enableDocsLink = true,
  enableGithubLink = true,
  enableThemeToggle = false,
  enableLayoutToggle = false,
  enableLayoutViewToggle = true,
  logoScale = 1,
  logoTransformY = 0,
  enableFeedbackLink = true,
}: SiteHeaderProps) {
  const isMobile = useMediaQuery('(max-width: 640px)');

  return (
    <header
      className={cn(
        'z-50 h-16 border-b bg-background px-4',
        'flex shrink-0 items-center gap-2',
        'transition-[width,height] ease-in-out sm:group-has-data-[collapsible=icon]/sidebar-wrapper:h-12',
        navigationMode === 'header' &&
          'h-13! border-none bg-background-subtle pt-4 pb-0',
        className,
      )}
    >
      <div className="flex h-full w-full items-center gap-1 lg:gap-2">
        {navigationMode === 'sidebar' && enableTitle && (
          <>
            <SidebarTrigger className="-ml-1" />
            <Separator
              className="mr-1 data-[orientation=vertical]:h-4 md:hidden"
              orientation="vertical"
            />
            <FreecrawlLogo className="font-semibold text-base tracking-tighter md:hidden" />
          </>
        )}

        {/* Logo */}
        {navigationMode === 'header' && enableTitle && (
          <div
            className={cn('left-7 z-50 block max-sm:pl-3 sm:fixed')}
            style={{
              top: `calc(${logoTransformY}px)`,
            }}
          >
            <FreecrawlLogo
              style={{
                transformOrigin: 'center center',
                fontSize: isMobile ? '16px' : `calc(16px * ${logoScale})`,
              }}
            />
          </div>
        )}

        <div className="ml-auto flex items-center gap-1">
          {[
            enableThemeToggle && <ThemeToggle key="theme" />,
            enableLayoutToggle && (
              <LayoutToggle currentMode={navigationMode} key="layout" />
            ),
            enableDocsLink && (
              <Tooltip key="docs">
                <TooltipTrigger asChild>
                  <Button
                    asChild
                    className="text-muted-foreground"
                    size="icon"
                    variant="ghost"
                  >
                    <Link
                      className="font-medium text-muted-foreground text-sm hover:text-foreground"
                      href={DOCS_URL}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <IconBook />
                      <span className="sr-only">Docs</span>
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Docs</p>
                </TooltipContent>
              </Tooltip>
            ),
            enableFeedbackLink && (
              <Tooltip key="feedback">
                <TooltipTrigger asChild>
                  <Button
                    asChild
                    className="h-7 text-muted-foreground"
                    key="feedback"
                    size="sm"
                    variant="ghost"
                  >
                    <Link
                      className="font-medium text-muted-foreground text-sm hover:text-foreground"
                      href={`${siteConfig.links.github}/issues/new`}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Feedback
                      <span className="sr-only">Feedback</span>
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Feedback</p>
                </TooltipContent>
              </Tooltip>
            ),
            enableGithubLink && (
              <Button
                asChild
                className="text-muted-foreground"
                key="github"
                size="icon"
                variant="ghost"
              >
                <Link
                  className="font-medium text-muted-foreground text-sm hover:text-foreground"
                  href={siteConfig.links.github}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <GitHubIcon className="size-[1.4rem]" />
                  <span className="sr-only">Github</span>
                </Link>
              </Button>
            ),
          ]
            .filter(Boolean)
            .flatMap((item, index, array) => [
              item,
              index < array.length - 1 && (
                <Separator
                  className="data-[orientation=vertical]:h-4"
                  key={`sep-${index}`}
                  orientation="vertical"
                />
              ),
            ])
            .filter(Boolean)}

          {(enableGithubLink ||
            enableThemeToggle ||
            enableLayoutToggle ||
            enableFeedbackLink ||
            enableDocsLink) && (
            <Separator
              className="mr-1 data-[orientation=vertical]:h-4"
              orientation="vertical"
            />
          )}

          <UserDropdown
            enableLayoutViewToggle={enableLayoutViewToggle}
            navigationMode={navigationMode}
          />
        </div>
      </div>
    </header>
  );
}
