import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/guard';
import { createClient } from '@/lib/supabase/server';
import { ElectionForm } from '@/components/admin/ElectionForm';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Alert } from '@/components/ui/Alert';
import { formatDateTime } from '@/lib/utils';
import { ArrowLeft, Users, KeyRound, BarChart3 } from 'lucide-react';
import { deletePositionAction, setElectionStatusAction, deleteElectionAction } from '@/app/actions/admin';
import { DeleteButton } from '@/components/admin/DeleteButton';
import { PositionForm } from '@/components/admin/PositionForm';

export const dynamic = 'force-dynamic';

export default async function ElectionDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();

  const { data: election } = await supabase.from('elections').select('*').eq('id', id).maybeSingle();
  if (!election) notFound();

  const [{ data: positions }, { count: candidateCount }, { count: codeCount }, { count: usedCount }, { count: ballotCount }] = await Promise.all([
    supabase.from('positions').select('*').eq('election_id', id).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
    supabase.from('candidates').select('*', { count: 'exact', head: true }).eq('election_id', id),
    supabase.from('invitation_codes').select('*', { count: 'exact', head: true }).eq('election_id', id),
    supabase.from('invitation_codes').select('*', { count: 'exact', head: true }).eq('election_id', id).eq('status', 'used'),
    supabase.from('ballots').select('*', { count: 'exact', head: true }).eq('election_id', id),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/elections" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-navy-900"><ArrowLeft className="h-4 w-4" /> Back to elections</Link>
        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold text-navy-900">{election.title}</h1>
              <StatusBadge status={election.status} />
              <StatusBadge status={election.results_visibility} />
            </div>
            <p className="mt-2 text-sm text-slate-600">{election.description || 'No description.'}</p>
            <p className="mt-1 text-xs text-slate-500">{formatDateTime(election.starts_at)} — {formatDateTime(election.ends_at)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <form action={setElectionStatusAction}><input type="hidden" name="id" value={election.id} /><input type="hidden" name="status" value="active" /><button className="btn-primary" type="submit">Activate</button></form>
            <form action={setElectionStatusAction}><input type="hidden" name="id" value={election.id} /><input type="hidden" name="status" value="suspended" /><button className="btn-outline" type="submit">Suspend</button></form>
            <form action={setElectionStatusAction}><input type="hidden" name="id" value={election.id} /><input type="hidden" name="status" value="completed" /><button className="btn-navy" type="submit">Complete</button></form>
          </div>
        </div>
      </div>

      {sp.error && <Alert type="error" message={sp.error} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4"><p className="text-sm text-slate-500">Positions</p><p className="mt-1 text-2xl font-bold text-navy-900">{positions?.length || 0}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Candidates</p><p className="mt-1 text-2xl font-bold text-navy-900">{candidateCount || 0}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Codes (used/total)</p><p className="mt-1 text-2xl font-bold text-navy-900">{usedCount || 0} / {codeCount || 0}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Ballots submitted</p><p className="mt-1 text-2xl font-bold text-navy-900">{ballotCount || 0}</p></div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-navy-900">Election settings</h2>
          <p className="mt-1 text-sm text-slate-600">Update details, timeline, status, and result visibility.</p>
          <div className="mt-5">
            <ElectionForm election={election as any} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-navy-900">Positions</h2>
            <p className="mt-1 text-sm text-slate-600">Create the offices students will vote for (e.g. President, Secretary).</p>
            <div className="mt-4 space-y-3">
              {(positions || []).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
                  <div>
                    <p className="font-medium text-navy-900">{p.title}</p>
                    <p className="text-xs text-slate-500">Order: {p.sort_order} {p.allow_abstention ? '• Abstention allowed' : ''}</p>
                  </div>
                  <form action={deletePositionAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="election_id" value={election.id} />
                    <DeleteButton label="Remove" confirmMessage="Remove this position? This is only allowed when no votes depend on it." />
                  </form>
                </div>
              ))}
              {!positions?.length && <p className="text-sm text-slate-500">No positions yet.</p>}
            </div>

            <PositionForm electionId={election.id} nextSortOrder={((positions?.length || 0) + 1) * 10} />
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-semibold text-navy-900">Quick links</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Link href={`/admin/candidates?election=${election.id}`} className="rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
                <Users className="h-5 w-5 text-bemsa-green" />
                <p className="mt-2 font-medium text-navy-900">Candidates</p>
                <p className="text-xs text-slate-500">Add &amp; manage</p>
              </Link>
              <Link href={`/admin/codes?election=${election.id}`} className="rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
                <KeyRound className="h-5 w-5 text-bemsa-green" />
                <p className="mt-2 font-medium text-navy-900">Codes</p>
                <p className="text-xs text-slate-500">Generate &amp; export</p>
              </Link>
              <Link href={`/admin/results?election=${election.id}`} className="rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
                <BarChart3 className="h-5 w-5 text-bemsa-green" />
                <p className="mt-2 font-medium text-navy-900">Results</p>
                <p className="text-xs text-slate-500">Aggregate stats</p>
              </Link>
            </div>
          </div>

          <div className="card border-red-200 p-6">
            <h2 className="text-lg font-semibold text-red-700">Danger zone</h2>
            <p className="mt-1 text-sm text-slate-600">Deleting an election is only possible before any ballots are submitted.</p>
            <form action={deleteElectionAction} className="mt-4">
              <input type="hidden" name="id" value={election.id} />
              <DeleteButton label="Delete election" className="btn-danger text-white hover:text-white" confirmMessage="Delete this election? This cannot be undone and will remove related positions/candidates/codes." />
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
