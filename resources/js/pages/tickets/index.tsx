import { PaginationNav } from '@/components/pagination-nav';
import { SortableTableHead } from '@/components/sortable-table-head';
import TicketStatusBadge from '@/components/ticket-status-badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { type Paginated, type TicketCategory, type TicketListItem, type TicketStatus, ticketCategories, ticketCategoryLabel } from '@/types/tickets';
import { Head, Link, router } from '@inertiajs/react';
import { Search, Ticket as TicketIcon } from 'lucide-react';
import { useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Tickets', href: '/tickets' }];

interface TicketsIndexProps {
    tickets: Paginated<TicketListItem>;
    filters: {
        status?: TicketStatus;
        category?: TicketCategory;
        search?: string;
        sort_by?: string;
        sort_order?: string;
    };
}

function updateQuery(params: Record<string, string | undefined>) {
    router.get('/tickets', params, { preserveState: true, replace: true });
}

export default function TicketsIndex({ tickets, filters }: TicketsIndexProps) {
    const [search, setSearch] = useState(filters.search ?? '');

    const debouncedSearch = useDebouncedCallback((value: string) => {
        updateQuery({ ...filters, search: value || undefined });
    }, 300);

    function handleSort(column: string) {
        const sortOrder = filters.sort_by === column && filters.sort_order === 'asc' ? 'desc' : 'asc';
        updateQuery({ ...filters, sort_by: column, sort_order: sortOrder });
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tickets" />
            <div className="flex h-full flex-1 flex-col gap-5 rounded-xl p-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <TicketIcon className="h-5 w-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Tickets</h1>
                        <p className="text-sm text-muted-foreground">{tickets.total} total tickets</p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-3">
                    <div className="relative max-w-xs flex-1">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search by subject or sender..."
                            className="pl-9"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                debouncedSearch(e.target.value);
                            }}
                        />
                    </div>

                    <Select
                        value={filters.status ?? 'all'}
                        onValueChange={(value) => updateQuery({ ...filters, status: value === 'all' ? undefined : (value as TicketStatus) })}
                    >
                        <SelectTrigger className="w-[160px]">
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All statuses</SelectItem>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select
                        value={filters.category ?? 'all'}
                        onValueChange={(value) => updateQuery({ ...filters, category: value === 'all' ? undefined : (value as TicketCategory) })}
                    >
                        <SelectTrigger className="w-[200px]">
                            <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All categories</SelectItem>
                            {ticketCategories.map((category) => (
                                <SelectItem key={category} value={category}>
                                    {ticketCategoryLabel[category]}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <Card className="overflow-hidden py-0 shadow-sm">
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <SortableTableHead column="subject" sortBy={filters.sort_by} sortOrder={filters.sort_order} onSort={handleSort}>
                                        Subject
                                    </SortableTableHead>
                                    <SortableTableHead
                                        column="sender_name"
                                        sortBy={filters.sort_by}
                                        sortOrder={filters.sort_order}
                                        onSort={handleSort}
                                    >
                                        Sender
                                    </SortableTableHead>
                                    <SortableTableHead column="category" sortBy={filters.sort_by} sortOrder={filters.sort_order} onSort={handleSort}>
                                        Category
                                    </SortableTableHead>
                                    <SortableTableHead column="status" sortBy={filters.sort_by} sortOrder={filters.sort_order} onSort={handleSort}>
                                        Status
                                    </SortableTableHead>
                                    <SortableTableHead
                                        column="created_at"
                                        sortBy={filters.sort_by}
                                        sortOrder={filters.sort_order}
                                        onSort={handleSort}
                                    >
                                        Created
                                    </SortableTableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {tickets.data.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                                            No tickets found.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {tickets.data.map((ticket) => (
                                    <TableRow key={ticket.id} className="cursor-pointer" onClick={() => router.visit(`/tickets/${ticket.id}`)}>
                                        <TableCell className="font-medium">
                                            <Link href={`/tickets/${ticket.id}`}>{ticket.subject}</Link>
                                        </TableCell>
                                        <TableCell>
                                            <div>{ticket.sender_name}</div>
                                            <div className="text-sm text-muted-foreground">{ticket.sender_email}</div>
                                        </TableCell>
                                        <TableCell>{ticket.category ? ticketCategoryLabel[ticket.category] : '—'}</TableCell>
                                        <TableCell>
                                            <TicketStatusBadge status={ticket.status} />
                                        </TableCell>
                                        <TableCell>{new Date(ticket.created_at).toLocaleDateString()}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <PaginationNav links={tickets.links} lastPage={tickets.last_page} />
            </div>
        </AppLayout>
    );
}
