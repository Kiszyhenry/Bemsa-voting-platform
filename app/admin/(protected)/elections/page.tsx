import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/guard';
import { createClient } from '@/lib/supabase/server';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/lib/utils';
import { Plus, CalendarCheck2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ElectionsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: elections, error } = await supabase.from('elections').select('*').order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-bemsa-green">Election management</p>
          <h1 className="mt-1 text-3xl font-bold text-navy-900">Elections</h1>
          <p className="mt-2 text-sm text-slate-600">Create and manage BEMSA elections, timelines, and settings.</p>
        </div>
        <Link href="/admin/elections/new" className="btn-primary"><Plus className="h-4 w-4" /> New election</Link>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Failed to load elections: {error.message}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Results</th>
                <th className="px-4 py-3 font-semibold">Starts</th>
                <th className="px-4 py-3 font-semibold">Ends</th>
                <th className="px-4 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(elections || []).map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-navy-900">{e.title}</div>
                    <div className="max-w-md truncate text-xs text-slate-500">{e.description || 'No description'}</div>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={e.status} /></td>
                  <td className="px-4 py-3"><StatusBadge status={e.results_visibility} /></td>
                  <td className="px-4 py-3 text-slate-600">{formatDateTime(e.starts_at)}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDateTime(e.ends_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/elections/${e.id}`} className="font-medium text-bemsa-green hover:underline">Manage</Link>
                  </td>
                </tr>
              ))}
              {!elections?.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <CalendarCheck2 className="mx-auto h-10 w-10 text-slate-300" />
                    <p className="mt-3 font-medium text-navy-900">No elections yet</p>
                    <p className="mt-1 text-slate-500">Create your first election to get started.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
