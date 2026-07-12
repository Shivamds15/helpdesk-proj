import TicketStatusBadge from '@/components/ticket-status-badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { type Paginated, type TicketCategory, type TicketListItem, type TicketStatus, ticketCategories, ticketCategoryLabel } from '@/types/tickets';
import { Head, Link, router } from '@inertiajs/react';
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

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tickets" />
            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <h1 className="text-2xl font-semibold tracking-tight">Tickets</h1>

                <div className="flex flex-wrap gap-3">
                    <Input
                        placeholder="Search by subject or sender..."
                        className="max-w-xs"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            debouncedSearch(e.target.value);
                        }}
                    />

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

                <Card>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Subject</TableHead>
                                    <TableHead>Sender</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Created</TableHead>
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

                {tickets.last_page > 1 && (
                    <div className="flex justify-center gap-2">
                        {tickets.links.map((link, index) => (
                            <button
                                key={index}
                                disabled={!link.url}
                                onClick={() => link.url && router.visit(link.url, { preserveState: true })}
                                className={`rounded-md px-3 py-1 text-sm ${
                                    link.active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
                                } ${!link.url ? 'cursor-not-allowed opacity-50' : ''}`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
