'use client';

import { LayoutPanelLeftIcon } from '@freecrawl/ui/components/icons/layout-panel-left';
import { LayoutPanelTopIcon } from '@freecrawl/ui/components/icons/layout-panel-top';
import { Button } from '@freecrawl/ui/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@freecrawl/ui/components/ui/tooltip';
import {
  type NavigationMode,
  setNavigationMode,
} from '@/hooks/use-navigation-mode';

interface LayoutToggleProps {
  currentMode: NavigationMode;
}

export function LayoutToggle({ currentMode }: LayoutToggleProps) {
  const toggleMode = () => {
    const newMode = currentMode === 'sidebar' ? 'header' : 'sidebar';
    setNavigationMode(newMode);
  };

  const tooltipContent =
    currentMode === 'sidebar'
      ? 'Switch to header tabs navigation'
      : 'Switch to sidebar navigation';

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          className="h-9 w-9 text-muted-foreground"
          onClick={toggleMode}
          size="icon"
          variant="ghost"
        >
          {currentMode === 'sidebar' ? (
            <LayoutPanelTopIcon className="h-4 w-4" />
          ) : (
            <LayoutPanelLeftIcon className="h-4 w-4" />
          )}
          <span className="sr-only">{tooltipContent}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltipContent}</TooltipContent>
    </Tooltip>
  );
}

export function LayoutViewToggle({ currentMode }: LayoutToggleProps) {
  const toggleMode = (mode: NavigationMode) => {
    if (mode === currentMode) {
      return;
    }

    setNavigationMode(mode);
  };

  const handleClick = (
    e: React.MouseEvent<HTMLButtonElement>,
    mode: NavigationMode,
  ) => {
    e.preventDefault();
    toggleMode(mode);
  };

  const buttonCN =
    'flex w-full flex-col items-center gap-2 border hover:bg-accent p-3 rounded-md bg-accent/20';

  return (
    <div className="flex w-full justify-between gap-x-2 py-2">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            className={buttonCN}
            onClick={(e) => handleClick(e, 'header')}
            type="button"
          >
            <LayoutPanelTopIcon svgClassName="size-7 text-muted-foreground/70 stroke-[1.2px]" />
            <span className="text-xs">Vercel Tabs</span>
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <span>Vercel-like Tabs</span>
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            className={buttonCN}
            onClick={(e) => handleClick(e, 'sidebar')}
            type="button"
          >
            <LayoutPanelLeftIcon svgClassName="size-7 text-muted-foreground/70 stroke-[1.2px]" />
            <span className="text-xs">Sidebar</span>
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <span>Resizeable Sidebar</span>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
