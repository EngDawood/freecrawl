'use client';

import {
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
} from '@freecrawl/ui/components/ai-elements/prompt-input';
import { CpuIcon } from '@freecrawl/ui/components/icons/cpu';
import { Badge } from '@freecrawl/ui/components/ui/badge';
import { Button } from '@freecrawl/ui/components/ui/button';
import { Input } from '@freecrawl/ui/components/ui/input';
import { Label } from '@freecrawl/ui/components/ui/label';
import { Switch } from '@freecrawl/ui/components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@freecrawl/ui/components/ui/tooltip';
import { useRef, useState } from 'react';
import {
  usePlaygroundActionsSelector,
  usePlaygroundCoreSelector,
  usePlaygroundOptionsSelector,
} from '@/contexts/playground-context';
import {
  type BrowserOperation,
  type BrowserOperationToOptions,
  DEFAULT_BROWSER_OPTIONS,
  isBrowserOperation,
} from '@/lib/playground/browser-operations';
import { isEqual } from '@/utils/playground/deep-equal';

type Field = { label: string; tooltip: string; min?: number; max?: number };
type Fields = {
  [Op in BrowserOperation]: Record<keyof BrowserOperationToOptions[Op], Field>;
};

const TITLES: Record<BrowserOperation, string> = {
  scrapePage: 'Scrape Options',
  searchWeb: 'Search Options',
  mapSite: 'Map Options',
};

/** The control for each field follows from the type of its default value. */
const FIELDS: Fields = {
  scrapePage: {
    onlyMainContent: {
      label: 'Main Content Only',
      tooltip: 'Drop the navigation, header and footer',
    },
    screenshot: {
      label: 'Screenshot',
      tooltip: 'Capture the visible part of the page',
    },
    fullPageScreenshot: {
      label: 'Full Page Screenshot',
      tooltip: 'Capture the whole page from top to bottom',
    },
    waitFor: {
      label: 'Extra Wait (ms)',
      tooltip: 'Wait longer for slow content, up to 30000',
      min: 0,
      max: 30_000,
    },
  },
  searchWeb: {
    includeContent: {
      label: 'Include Page Content',
      tooltip: 'Open every result and return it as markdown',
    },
    limit: {
      label: 'Results',
      tooltip: 'Number of results, 1 to 10',
      min: 1,
      max: 10,
    },
  },
  mapSite: {
    includeSubdomains: {
      label: 'Include Subdomains',
      tooltip: 'Also keep links to subdomains found on the page',
    },
    ignoreSitemap: {
      label: 'Ignore Sitemap',
      tooltip: 'Use only the links on the page, not sitemap.xml',
    },
    search: {
      label: 'Filter',
      tooltip: 'Keep only URLs that contain this text',
    },
    limit: {
      label: 'Maximum URLs',
      tooltip: 'From 1 to 5000',
      min: 1,
      max: 5000,
    },
  },
};

export function BrowserOptionsMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const iconRef = useRef<{
    startAnimation: () => void;
    stopAnimation: () => void;
  }>(null);
  const operation = usePlaygroundCoreSelector('selectedOperation');
  const { options, setOptions } =
    usePlaygroundOptionsSelector('currentQueryState');
  const resetToDefaults = usePlaygroundActionsSelector('resetToDefaults');

  if (!isBrowserOperation(operation)) {
    return null;
  }

  const defaults: Record<string, unknown> = DEFAULT_BROWSER_OPTIONS[operation];
  const values = options as Record<string, unknown>;
  const change = (key: string, value: unknown) =>
    setOptions((previous) => ({ ...previous, [key]: value }));

  return (
    <Tooltip>
      <PromptInputActionMenu onOpenChange={setIsOpen} open={isOpen}>
        <TooltipTrigger asChild>
          <PromptInputActionMenuTrigger
            className="cursor-help"
            data-customized={isEqual(values, defaults) ? 'false' : 'true'}
            data-state={isOpen ? 'open' : 'closed'}
            onMouseEnter={() => iconRef.current?.startAnimation()}
            onMouseLeave={() => iconRef.current?.stopAnimation()}
          >
            <CpuIcon
              className="group-hover:!text-blue-600 group-data-[customized=true]:text-blue-600"
              ref={iconRef}
            />
          </PromptInputActionMenuTrigger>
        </TooltipTrigger>
        <PromptInputActionMenuContent
          alignOffset={-4}
          className="w-fit overflow-visible p-0"
          onCloseAutoFocus={(e) => e.preventDefault()}
          sideOffset={10}
        >
          <div className="min-w-80 space-y-4 p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-sm">{TITLES[operation]}</h3>
              <Button
                className="text-xs"
                onClick={() => resetToDefaults(operation)}
                size="sm"
                variant="outline"
              >
                Reset
              </Button>
            </div>
            <div className="space-y-4">
              {Object.entries<Field>(FIELDS[operation]).map(([key, field]) => (
                <OptionField
                  defaultValue={defaults[key]}
                  field={field}
                  id={`${operation}-${key}`}
                  key={key}
                  onChange={(value) => change(key, value)}
                  value={values[key]}
                />
              ))}
            </div>
            <div className="border-t pt-3">
              <p className="text-muted-foreground text-xs">
                * Runs in a real browser and uses Browser Rendering quota
              </p>
            </div>
          </div>
        </PromptInputActionMenuContent>
        <TooltipContent align="start" side="bottom">
          <p>Configure the browser request</p>
        </TooltipContent>
      </PromptInputActionMenu>
    </Tooltip>
  );
}

function OptionField({
  id,
  field,
  value,
  defaultValue,
  onChange,
}: {
  id: string;
  field: Field;
  value: unknown;
  defaultValue: unknown;
  onChange: (value: unknown) => void;
}) {
  const isSwitch = typeof defaultValue === 'boolean';
  const label = (
    <Label className="cursor-pointer text-sm" htmlFor={id}>
      {field.label}
      <Badge
        className="ml-2 text-muted-foreground text-xs uppercase"
        variant="outline"
      >
        {defaultValue === ''
          ? 'Optional'
          : `Default: ${isSwitch ? (defaultValue ? 'On' : 'Off') : defaultValue}`}
      </Badge>
    </Label>
  );

  return (
    <div className="space-y-1">
      {isSwitch ? (
        <div className="flex w-fit items-center space-x-2">
          <Switch
            checked={Boolean(value)}
            id={id}
            onCheckedChange={(checked) => onChange(checked)}
          />
          {label}
        </div>
      ) : (
        <>
          {label}
          <Input
            defaultValue={String(value)}
            id={id}
            // Remount when Reset or another tab changes the value.
            key={String(value)}
            max={field.max}
            min={field.min}
            onBlur={(event) => {
              const text = event.target.value;
              if (typeof defaultValue !== 'number') {
                onChange(text.trim());
                return;
              }
              const number = Math.round(Number(text));
              const { min = 0, max = number } = field;
              const next =
                text === '' || Number.isNaN(number)
                  ? defaultValue
                  : Math.min(Math.max(number, min), max);
              event.target.value = String(next);
              onChange(next);
            }}
            onKeyDown={(event) => {
              // Keep typing out of the menu's keyboard search.
              event.stopPropagation();
              if (event.key === 'Enter') {
                event.currentTarget.blur();
              }
            }}
            type={typeof defaultValue === 'number' ? 'number' : 'text'}
          />
        </>
      )}
      <p className="text-muted-foreground text-xs">{field.tooltip}</p>
    </div>
  );
}
