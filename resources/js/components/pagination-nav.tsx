import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationNavProps {
    links: PaginationLink[];
    lastPage: number;
}

export function PaginationNav({ links, lastPage }: PaginationNavProps) {
    if (lastPage <= 1) {
        return null;
    }

    return (
        <div className="flex justify-center gap-1">
            {links.map((link, index) => (
                <button
                    key={index}
                    disabled={!link.url}
                    onClick={() => link.url && router.visit(link.url, { preserveState: true })}
                    className={cn(
                        'min-w-9 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                        link.active
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        !link.url && 'cursor-not-allowed opacity-40 hover:bg-transparent hover:text-muted-foreground',
                    )}
                    dangerouslySetInnerHTML={{ __html: link.label }}
                />
            ))}
        </div>
    );
}
