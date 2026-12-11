import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/guard';
import { createClient } from '@/lib/supabase/server';
import { StatCard, Alert } from '@/components/ui/Alert';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/lib/utils';
import { CalendarCheck2, Users, KeyRound, Vote, Plus, ArrowRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: elections } = await supabase.from('elections').select('*').order('created_at', { ascending: false });
  const active = elections?.find((e) => e.status === 'active') || elections?.[0] || null;

  let stats = { total_candidates: 0, total_codes: 0, used_codes: 0, unused_codes: 0, revoked_codes: 0, total_ballots: 0 };
  let positionsCount = 0;

  if (active) {
    const { data: statData } = await supabase.rpc('get_admin_dashboard_stats', { p_election_id: active.id });
    if (statData && typeof statData === 'object') stats = { ...stats, ...(statData as any) };
    const { count } = await supabase.from('positions').select('*', { count: 'exact', head: true }).eq('election_id', active.id);
    positionsCount = count || 0;
  } else {
    const [{ count: candCount }, { count: codeCount }, { count: usedCount }, { count: unusedCount }, { count: ballotCount }] = await Promise.all([
      supabase.from('candidates').select('*', { count: 'exact', head: true }),
      supabase.from('invitation_codes').select('*', { count: 'exact', head: true }),
      supabase.from('invitation_codes').select('*', { count: 'exact', head: true }).eq('status', 'used'),
      supabase.from('invitation_codes').select('*', { count: 'exact', head: true }).eq('status', 'unused'),
      supabase.from('ballots').select('*', { count: 'exact', head: true }),
    ]);
    stats = {
      total_candidates: candCount || 0,
      total_codes: codeCount || 0,
      used_codes: usedCount || 0,
      unused_codes: unusedCount || 0,
      revoked_codes: 0,
      total_ballots: ballotCount || 0,
    };
  }

  const { data: recentLogs } = await supabase
    .from('audit_logs')
    .select('id, action, entity_type, metadata, created_at, profiles(full_name)')
    .order('created_at', { ascending: false })
    .limit(8);

  const envMissing = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('YOUR_PROJECT_REF');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-bemsa-green">BEMSA Election Administration</p>
          <h1 className="mt-1 text-3xl font-bold text-navy-900">Dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">Monitor election setup, voting activity, and administrative actions.</p>
        </div>
        <Link href="/admin/elections/new" className="btn-primary w-full sm:w-auto">
          <Plus className="h-4 w-4" /> Create election
        </Link>
      </div>

      {envMissing ? (
        <Alert type="warning" message="Supabase environment variables are not configured yet. Add your Supabase URL/keys to .env.local and run the SQL migrations in db/migrations/ before using live data features." />
      ) : null}

      {active ? (
        <div className="card p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-navy-900">Current election: {active.title}</h2>
                <StatusBadge status={active.status} />
                <StatusBadge status={active.results_visibility} />
              </div>
              <p className="mt-1 text-sm text-slate-600">{active.description || 'No description provided.'}</p>
              <p className="mt-2 text-xs text-slate-500">
                {formatDateTime(active.starts_at)} — {formatDateTime(active.ends_at)} • {positionsCount} position(s)
              </p>
            </div>
            <Link href={`/admin/elections/${active.id}`} className="btn-outline w-full lg:w-auto">
              Manage election <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="card p-8 text-center">
          <CalendarCheck2 className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-lg font-semibold text-navy-900">No election yet</h2>
          <p className="mt-1 text-sm text-slate-600">Create your first BEMSA election to start registering candidates and generating invitation codes.</p>
          <Link href="/admin/elections/new" className="btn-primary mt-5">Create election</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered candidates" value={stats.total_candidates} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Invitation codes" value={stats.total_codes} icon={<KeyRound className="h-5 w-5" />} sub={`${stats.unused_codes} unused`} />
        <StatCard label="Votes submitted" value={stats.total_ballots} icon={<Vote className="h-5 w-5" />} sub={`${stats.used_codes} codes used`} />
        <StatCard label="Unused codes" value={stats.unused_codes} icon={<CalendarCheck2 className="h-5 w-5" />} sub={stats.revoked_codes ? `${stats.revoked_codes} revoked` : 'Ready for distribution'} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900">Recent elections</h2>
            <Link href="/admin/elections" className="text-sm font-medium text-bemsa-green hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {(elections || []).slice(0, 5).map((e) => (
              <Link key={e.id} href={`/admin/elections/${e.id}`} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate font-medium text-navy-900">{e.title}</p>
                  <p className="text-xs text-slate-500">{formatDateTime(e.starts_at)}</p>
                </div>
                <StatusBadge status={e.status} />
              </Link>
            ))}
            {!elections?.length && <p className="text-sm text-slate-500">No elections created yet.</p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900">Recent admin activity</h2>
            <Link href="/admin/audit-logs" className="text-sm font-medium text-bemsa-green hover:underline">View logs</Link>
          </div>
          <div className="space-y-3">
            {(recentLogs || []).map((log: any) => (
              <div key={log.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-navy-900">{formatAction(log.action)}</p>
                  <p className="text-xs text-slate-500">{(log.profiles as any)?.full_name || 'Admin'} • {log.entity_type}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-500">{formatDateTime(log.created_at)}</span>
              </div>
            ))}
            {!recentLogs?.length && <p className="text-sm text-slate-500">No activity logged yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function formatAction(action: string) {
  return action.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}
