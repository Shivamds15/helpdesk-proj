import { Badge } from '@/components/ui/badge';
import { type TicketStatus } from '@/types/tickets';

const statusVariant: Record<TicketStatus, 'default' | 'secondary' | 'outline'> = {
    new: 'outline',
    processing: 'outline',
    open: 'default',
    resolved: 'secondary',
    closed: 'outline',
};

const statusLabel: Record<TicketStatus, string> = {
    new: 'New',
    processing: 'Processing',
    open: 'Open',
    resolved: 'Resolved',
    closed: 'Closed',
};

export default function TicketStatusBadge({ status }: { status: TicketStatus }) {
    return <Badge variant={statusVariant[status]}>{statusLabel[status]}</Badge>;
}
