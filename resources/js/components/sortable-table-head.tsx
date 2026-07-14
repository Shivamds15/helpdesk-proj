import { TableHead } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';

interface SortableTableHeadProps {
    column: string;
    sortBy?: string;
    sortOrder?: string;
    onSort: (column: string) => void;
    className?: string;
    children: React.ReactNode;
}

export function SortableTableHead({ column, sortBy, sortOrder, onSort, className, children }: SortableTableHeadProps) {
    const isActive = sortBy === column;

    return (
        <TableHead className={cn('select-none', className)}>
            <button
                type="button"
                onClick={() => onSort(column)}
                className={cn(
                    'group inline-flex items-center gap-1.5 rounded transition-colors hover:text-foreground',
                    isActive && 'text-foreground',
                )}
            >
                {children}
                {isActive ? (
                    sortOrder === 'asc' ? (
                        <ArrowUp className="h-3.5 w-3.5 text-primary" />
                    ) : (
                        <ArrowDown className="h-3.5 w-3.5 text-primary" />
                    )
                ) : (
                    <ChevronsUpDown className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-50" />
                )}
            </button>
        </TableHead>
    );
}
