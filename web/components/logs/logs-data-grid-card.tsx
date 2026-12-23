import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
} from '@freecrawl/ui/components/reui/card';
import { DataGridPagination } from '@freecrawl/ui/components/reui/data-grid-pagination';
import { DataGridTable } from '@freecrawl/ui/components/reui/data-grid-table';
import { ScrollArea, ScrollBar } from '@freecrawl/ui/components/ui/scroll-area';

interface LogsDataGridCardProps {
  children: React.ReactNode;
}

export function LogsDataGridCard({ children }: LogsDataGridCardProps) {
  return (
    <Card className="mb-10">
      <CardHeader className="w-full p-4">{children}</CardHeader>
      <CardTable>
        <ScrollArea className="w-full overflow-x-hidden">
          <DataGridTable />
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardTable>
      <CardFooter>
        <DataGridPagination />
      </CardFooter>
    </Card>
  );
}
