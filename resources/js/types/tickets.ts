export type TicketStatus = 'new' | 'processing' | 'open' | 'resolved' | 'closed';

export type TicketCategory = 'general_question' | 'technical_question' | 'refund_request';

export type SenderType = 'agent' | 'customer';

export const ticketStatuses: TicketStatus[] = ['open', 'resolved', 'closed'];

export const ticketCategories: TicketCategory[] = ['general_question', 'technical_question', 'refund_request'];

export const ticketCategoryLabel: Record<TicketCategory, string> = {
    general_question: 'General Question',
    technical_question: 'Technical Question',
    refund_request: 'Refund Request',
};

export interface TicketReply {
    id: number;
    body: string;
    body_html: string | null;
    sender_type: SenderType;
    ticket_id: number;
    user_id: number | null;
    user: { id: number; name: string } | null;
    created_at: string;
}

export interface TicketListItem {
    id: number;
    subject: string;
    status: TicketStatus;
    category: TicketCategory | null;
    sender_name: string;
    sender_email: string;
    created_at: string;
}

export interface Ticket extends TicketListItem {
    body: string;
    body_html: string | null;
    assigned_to_id: number | null;
    assigned_to: { id: number; name: string } | null;
    replies: TicketReply[];
    updated_at: string;
}

export interface Agent {
    id: number;
    name: string;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}
