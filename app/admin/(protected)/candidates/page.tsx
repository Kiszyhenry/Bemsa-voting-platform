import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/guard';
import { createClient } from '@/lib/supabase/server';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Alert } from '@/components/ui/Alert';
import { CandidateManager } from '@/components/admin/CandidateManager';
import { Users } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function CandidatesPage({ searchParams }: { searchParams: Promise<{ election?: string; edit?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const supabase = await createClient();

  const { data: elections } = await supabase.from('elections').select('id,title,status').order('created_at', { ascending: false });
  const selectedElectionId = sp.election || elections?.[0]?.id || '';

  const { data: positions } = selectedElectionId
    ? await supabase.from('positions').select('*').eq('election_id', selectedElectionId).order('sort_order', { ascending: true })
    : { data: [] as any[] };

  const { data: candidates } = selectedElectionId
    ? await supabase.from('candidates').select('*, positions(title)').eq('election_id', selectedElectionId).order('created_at', { ascending: false })
    : { data: [] as any[] };

  const selectedElection = elections?.find((e) => e.id === selectedElectionId) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-bemsa-green">Election management</p>
          <h1 className="mt-1 text-3xl font-bold text-navy-900">Candidates</h1>
          <p className="mt-2 text-sm text-slate-600">Register and manage candidates for each electoral position.</p>
        </div>
        {selectedElectionId && (
          <Link href={`/admin/elections/${selectedElectionId}`} className="btn-outline">Manage election</Link>
        )}
      </div>

      {!elections?.length ? (
        <div className="card p-8 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-lg font-semibold text-navy-900">No election found</h2>
          <p className="mt-1 text-sm text-slate-500">Create an election first, then add positions and candidates.</p>
          <Link href="/admin/elections/new" className="btn-primary mt-4">Create election</Link>
        </div>
      ) : (
        <>
          <div className="card p-4">
            <form className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="label" htmlFor="election">Election</label>
                <select id="election" name="election" defaultValue={selectedElectionId} className="input">
                  {elections.map((e) => (
                    <option key={e.id} value={e.id}>{e.title}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-outline">Switch</button>
            </form>
            {selectedElection && (
              <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                <span>Selected:</span>
                <span className="font-medium text-navy-900">{selectedElection.title}</span>
                <StatusBadge status={selectedElection.status} />
              </div>
            )}
          </div>

          {!positions?.length ? (
            <Alert type="warning" message="This election has no positions yet. Add positions on the election page before registering candidates." />
          ) : null}

          <CandidateManager
            electionId={selectedElectionId}
            positions={(positions || []) as any}
            candidates={(candidates || []) as any}
            editId={sp.edit}
          />
        </>
      )}
    </div>
  );
}
