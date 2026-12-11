import { cn } from '@/lib/utils';

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    upcoming: 'bg-amber-100 text-amber-800',
    active: 'bg-green-100 text-green-800',
    suspended: 'bg-red-100 text-red-800',
    completed: 'bg-slate-100 text-slate-700',
    unused: 'bg-blue-100 text-blue-800',
    used: 'bg-green-100 text-green-800',
    revoked: 'bg-red-100 text-red-800',
    expired: 'bg-slate-100 text-slate-700',
    hidden: 'bg-slate-100 text-slate-700',
    live: 'bg-green-100 text-green-800',
    published: 'bg-navy-100 text-navy-800',
  };
  const labels: Record<string, string> = {
    upcoming: 'Upcoming', active: 'Active', suspended: 'Suspended', completed: 'Completed',
    unused: 'Unused', used: 'Used', revoked: 'Revoked', expired: 'Expired',
    hidden: 'Hidden', live: 'Live Progress', published: 'Published',
  };
  return <span className={cn('badge', map[status] || 'bg-slate-100 text-slate-700')}>{labels[status] || status}</span>;
}
