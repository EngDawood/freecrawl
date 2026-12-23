import { TailwindIndicator } from '@freecrawl/ui/components/theme/tailwind-indicator';
import { TooltipProvider } from '@freecrawl/ui/components/ui/tooltip';
import { ThemeProvider } from 'next-themes';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import type { ReactNode } from 'react';
import { QueryProviders } from './query.provider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      disableTransitionOnChange
      enableColorScheme
      enableSystem
    >
      <TooltipProvider delayDuration={0}>
        <NuqsAdapter>
          <QueryProviders>{children}</QueryProviders>
        </NuqsAdapter>
      </TooltipProvider>
      <TailwindIndicator />
    </ThemeProvider>
  );
}
