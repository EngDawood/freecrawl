import { cn } from '@freecrawl/ui/lib/utils';
import { IconBolt } from '@tabler/icons-react';

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground',
        className,
      )}
    >
      <IconBolt aria-hidden="true" className="size-2/3" />
    </span>
  );
}
