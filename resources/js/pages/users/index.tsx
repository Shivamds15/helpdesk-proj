import InputError from '@/components/input-error';
import { PaginationNav } from '@/components/pagination-nav';
import { SortableTableHead } from '@/components/sortable-table-head';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Role } from '@/types';
import { type Paginated } from '@/types/tickets';
import { Head, router, useForm } from '@inertiajs/react';
import { LoaderCircle, Pencil, Plus, Search, Trash2, Users as UsersIcon } from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Users', href: '/users' }];

interface ManagedUser {
    id: number;
    name: string;
    email: string;
    role: Role;
    created_at: string;
}

interface UsersIndexProps {
    users: Paginated<ManagedUser>;
    filters: {
        search?: string;
        sort_by?: string;
        sort_order?: string;
    };
}

function updateQuery(params: Record<string, string | undefined>) {
    router.get('/users', params, { preserveState: true, replace: true });
}

function CreateUserDialog() {
    const [open, setOpen] = useState(false);
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({ name: '', email: '', password: '' });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post('/users', {
            onSuccess: () => {
                setOpen(false);
                reset();
            },
        });
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                setOpen(value);
                if (!value) {
                    clearErrors();
                    reset();
                }
            }}
        >
            <DialogTrigger asChild>
                <Button>
                    <Plus className="h-4 w-4" />
                    Add Agent
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add Agent</DialogTitle>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Name</Label>
                        <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} autoFocus />
                        <InputError message={errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" value={data.email} onChange={(e) => setData('email', e.target.value)} />
                        <InputError message={errors.email} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" type="password" value={data.password} onChange={(e) => setData('password', e.target.value)} />
                        <InputError message={errors.password} />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="secondary" type="button">
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={processing}>
                            {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                            Create
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function EditUserDialog({ user }: { user: ManagedUser }) {
    const [open, setOpen] = useState(false);
    const { data, setData, put, processing, errors, reset, clearErrors } = useForm({
        name: user.name,
        email: user.email,
        password: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        put(`/users/${user.id}`, {
            onSuccess: () => setOpen(false),
        });
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                setOpen(value);
                if (!value) {
                    clearErrors();
                    reset();
                }
            }}
        >
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon">
                    <Pencil className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Agent</DialogTitle>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor={`name-${user.id}`}>Name</Label>
                        <Input id={`name-${user.id}`} value={data.name} onChange={(e) => setData('name', e.target.value)} />
                        <InputError message={errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor={`email-${user.id}`}>Email</Label>
                        <Input id={`email-${user.id}`} type="email" value={data.email} onChange={(e) => setData('email', e.target.value)} />
                        <InputError message={errors.email} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor={`password-${user.id}`}>New Password</Label>
                        <Input
                            id={`password-${user.id}`}
                            type="password"
                            placeholder="Leave blank to keep current password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                        />
                        <InputError message={errors.password} />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="secondary" type="button">
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={processing}>
                            {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                            Save
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function DeleteUserButton({ user }: { user: ManagedUser }) {
    const [open, setOpen] = useState(false);
    const { delete: destroy, processing } = useForm();

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon">
                    <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Delete {user.name}?</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                    This will remove the agent's access and unassign any tickets currently assigned to them. This cannot be undone.
                </p>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        disabled={processing}
                        onClick={() => destroy(`/users/${user.id}`, { onSuccess: () => setOpen(false) })}
                    >
                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                        Delete
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function UsersIndex({ users, filters }: UsersIndexProps) {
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
            <Head title="Users" />
            <div className="flex h-full flex-1 flex-col gap-5 rounded-xl p-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <UsersIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
                            <p className="text-sm text-muted-foreground">{users.total} total users</p>
                        </div>
                    </div>
                    <CreateUserDialog />
                </div>

                <div className="relative max-w-xs">
                    <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search by name or email..."
                        className="pl-9"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            debouncedSearch(e.target.value);
                        }}
                    />
                </div>

                <Card className="overflow-hidden py-0 shadow-sm">
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <SortableTableHead column="name" sortBy={filters.sort_by} sortOrder={filters.sort_order} onSort={handleSort}>
                                        Name
                                    </SortableTableHead>
                                    <SortableTableHead column="email" sortBy={filters.sort_by} sortOrder={filters.sort_order} onSort={handleSort}>
                                        Email
                                    </SortableTableHead>
                                    <SortableTableHead column="role" sortBy={filters.sort_by} sortOrder={filters.sort_order} onSort={handleSort}>
                                        Role
                                    </SortableTableHead>
                                    <SortableTableHead
                                        column="created_at"
                                        sortBy={filters.sort_by}
                                        sortOrder={filters.sort_order}
                                        onSort={handleSort}
                                    >
                                        Joined
                                    </SortableTableHead>
                                    <th className="w-24" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.data.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                                            No users found.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {users.data.map((user) => (
                                    <TableRow key={user.id}>
                                        <TableCell className="font-medium">{user.name}</TableCell>
                                        <TableCell>{user.email}</TableCell>
                                        <TableCell>
                                            <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>{user.role}</Badge>
                                        </TableCell>
                                        <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                                        <TableCell>
                                            <div className="flex justify-end gap-1">
                                                <EditUserDialog user={user} />
                                                {user.role !== 'admin' && <DeleteUserButton user={user} />}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <PaginationNav links={users.links} lastPage={users.last_page} />
            </div>
        </AppLayout>
    );
}
