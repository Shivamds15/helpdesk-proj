import api from '@/lib/axios';
import TicketStatusBadge from '@/components/ticket-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { type Agent, type Ticket, type TicketCategory, type TicketStatus, ticketCategories, ticketCategoryLabel } from '@/types/tickets';
import { Head, router, useForm } from '@inertiajs/react';
import { LoaderCircle, Sparkles, User, Wand2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface TicketShowProps {
    ticket: Ticket;
    agents: Agent[];
}

function extractErrorMessage(error: unknown, fallback: string): string {
    if (typeof error === 'object' && error !== null && 'response' in error) {
        const response = (error as { response?: { data?: { message?: string } } }).response;
        if (response?.data?.message) return response.data.message;
    }
    return fallback;
}

function TicketSummary({ ticket }: { ticket: Ticket }) {
    const [summary, setSummary] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const summarize = async () => {
        setLoading(true);
        setError(null);
        try {
            const { data } = await api.post<{ summary: string }>(`/tickets/${ticket.id}/summarize`);
            setSummary(data.summary);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to generate summary'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-3">
            <Button variant="outline" onClick={summarize} disabled={loading} className="gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                {loading ? 'Summarizing...' : 'Summarize'}
            </Button>

            {error && <p className="text-sm text-destructive">{error}</p>}

            {summary && (
                <Card className="border-primary/25 bg-primary/5">
                    <CardContent className="pt-6">
                        <div className="flex items-start gap-2.5">
                            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15">
                                <Sparkles className="h-3.5 w-3.5 text-primary" />
                            </div>
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{summary}</p>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}

export default function TicketShow({ ticket, agents }: TicketShowProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Tickets', href: '/tickets' },
        { title: ticket.subject, href: `/tickets/${ticket.id}` },
    ];

    const { data, setData, post, processing, reset, errors } = useForm({ body: '' });
    const [polishing, setPolishing] = useState(false);
    const [polishError, setPolishError] = useState<string | null>(null);

    const submitReply: FormEventHandler = (e) => {
        e.preventDefault();
        post(`/tickets/${ticket.id}/replies`, {
            preserveScroll: true,
            onSuccess: () => reset('body'),
        });
    };

    const polishReply = async () => {
        setPolishing(true);
        setPolishError(null);
        try {
            const { data: response } = await api.post<{ body: string }>(`/tickets/${ticket.id}/polish`, { body: data.body });
            setData('body', response.body);
        } catch (err) {
            setPolishError(extractErrorMessage(err, 'Failed to polish reply'));
        } finally {
            setPolishing(false);
        }
    };

    const updateTicket = (payload: Partial<{ status: TicketStatus; category: TicketCategory | null; assigned_to_id: number | null }>) => {
        router.patch(`/tickets/${ticket.id}`, payload, { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={ticket.subject} />
            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4 lg:flex-row">
                <div className="flex-1 space-y-4">
                    <Card>
                        <CardHeader>
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <CardTitle className="text-xl">{ticket.subject}</CardTitle>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {ticket.sender_name} &lt;{ticket.sender_email}&gt;
                                    </p>
                                </div>
                                <TicketStatusBadge status={ticket.status} />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm whitespace-pre-wrap">{ticket.body}</p>
                            <TicketSummary ticket={ticket} />
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        {ticket.replies.map((reply) => (
                            <Card key={reply.id} className={reply.sender_type === 'agent' ? 'border-primary/30' : ''}>
                                <CardHeader className="pb-2">
                                    <div className="flex items-center gap-2 text-sm font-medium">
                                        {reply.user_id === null && reply.sender_type === 'agent' ? (
                                            <>
                                                <Sparkles className="h-4 w-4 text-primary" />
                                                AI Agent
                                            </>
                                        ) : reply.sender_type === 'agent' ? (
                                            <>
                                                <User className="h-4 w-4" />
                                                {reply.user?.name ?? 'Agent'}
                                            </>
                                        ) : (
                                            ticket.sender_name
                                        )}
                                        <span className="font-normal text-muted-foreground">
                                            {new Date(reply.created_at).toLocaleString()}
                                        </span>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm whitespace-pre-wrap">{reply.body}</p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Reply</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitReply} className="space-y-3">
                                <Textarea
                                    value={data.body}
                                    onChange={(e) => setData('body', e.target.value)}
                                    placeholder="Write a reply..."
                                    rows={5}
                                />
                                {errors.body && <p className="text-sm text-destructive">{errors.body}</p>}
                                {polishError && <p className="text-sm text-destructive">{polishError}</p>}
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={data.body.trim() === '' || polishing || processing}
                                        onClick={polishReply}
                                    >
                                        {polishing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                                        {polishing ? 'Polishing...' : 'Polish'}
                                    </Button>
                                    <Button type="submit" disabled={processing || polishing || data.body.trim() === ''}>
                                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                        Send Reply
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>

                <div className="w-full space-y-4 lg:w-72">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-muted-foreground">Status</label>
                                <Select value={ticket.status} onValueChange={(value) => updateTicket({ status: value as TicketStatus })}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="open">Open</SelectItem>
                                        <SelectItem value="resolved">Resolved</SelectItem>
                                        <SelectItem value="closed">Closed</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <Separator />

                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-muted-foreground">Category</label>
                                <Select
                                    value={ticket.category ?? 'none'}
                                    onValueChange={(value) => updateTicket({ category: value === 'none' ? null : (value as TicketCategory) })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Uncategorized</SelectItem>
                                        {ticketCategories.map((category) => (
                                            <SelectItem key={category} value={category}>
                                                {ticketCategoryLabel[category]}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <Separator />

                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-muted-foreground">Assigned To</label>
                                <Select
                                    value={ticket.assigned_to_id ? String(ticket.assigned_to_id) : 'unassigned'}
                                    onValueChange={(value) =>
                                        updateTicket({ assigned_to_id: value === 'unassigned' ? null : Number(value) })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="unassigned">Unassigned</SelectItem>
                                        {agents.map((agent) => (
                                            <SelectItem key={agent.id} value={String(agent.id)}>
                                                {agent.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
