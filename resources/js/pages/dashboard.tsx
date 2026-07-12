import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { Clock, Sparkles, TicketIcon, TrendingUp, CircleDot } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];

interface Stats {
    totalTickets: number;
    openTickets: number;
    resolvedByAI: number;
    aiResolutionRate: number;
    avgResolutionTime: number;
}

interface DailyVolumePoint {
    date: string;
    tickets: number;
}

interface DashboardProps {
    stats: Stats;
    dailyVolume: DailyVolumePoint[];
}

function formatDuration(seconds: number): string {
    if (seconds <= 0) return 'N/A';

    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
}

const chartConfig = {
    tickets: {
        label: 'Tickets',
        color: 'var(--primary)',
    },
} satisfies ChartConfig;

export default function Dashboard({ stats, dailyVolume }: DashboardProps) {
    const cards = [
        { title: 'Total Tickets', value: stats.totalTickets, icon: TicketIcon },
        { title: 'Open Tickets', value: stats.openTickets, icon: CircleDot },
        { title: 'Resolved by AI', value: stats.resolvedByAI, icon: Sparkles },
        { title: 'AI Resolution Rate', value: `${stats.aiResolutionRate}%`, icon: TrendingUp },
        { title: 'Avg Resolution Time', value: formatDuration(stats.avgResolutionTime), icon: Clock },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    {cards.map((card) => (
                        <Card key={card.title}>
                            <CardHeader className="pb-2">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-[13px] font-medium text-muted-foreground">{card.title}</CardTitle>
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                                        <card.icon className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="text-3xl font-semibold tracking-tight">{card.value}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Tickets Per Day</CardTitle>
                        <CardDescription>Last 30 days</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={chartConfig} className="h-[300px] w-full">
                            <BarChart accessibilityLayer data={dailyVolume}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="date"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    tickFormatter={(value: string) => {
                                        const d = new Date(value + 'T00:00:00');
                                        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                                    }}
                                    interval="preserveStartEnd"
                                    minTickGap={40}
                                />
                                <ChartTooltip
                                    content={
                                        <ChartTooltipContent
                                            labelFormatter={(value: string) => {
                                                const d = new Date(value + 'T00:00:00');
                                                return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                                            }}
                                        />
                                    }
                                />
                                <Bar dataKey="tickets" fill="var(--color-tickets)" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
