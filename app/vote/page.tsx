import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { PublicHeader, PublicFooter } from '@/components/ui/PublicShell';
import { createAdminClient } from '@/lib/supabase/admin';
import { Alert } from '@/components/ui/Alert';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/lib/utils';
import { VoteBallotForm } from '@/components/voter/VoteBallotForm';
import { Clock, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

type VoteCookie = { codeHash: string; electionId: string; codeId: string; validatedAt: number };

export default async function VotePage({ searchParams }: { searchParams: Promise<{ election?: string }> }) {
  const sp = await searchParams;
  const store = await cookies();
  const raw = store.get('bemsa_vote')?.value;
  let cookie: VoteCookie | null = null;
  if (raw) {
    try { cookie = JSON.parse(raw); } catch { cookie = null; }
  }

  if (!cookie || !cookie.codeHash || !cookie.electionId) {
    redirect('/?error=' + encodeURIComponent('Please enter a valid invitation code to vote.'));
  }
  if (Date.now() - (cookie.validatedAt || 0) > 30 * 60 * 1000) {
    redirect('/?error=' + encodeURIComponent('Your voting session expired. Please enter your code again.'));
  }
  if (sp.election && sp.election !== cookie.electionId) {
    redirect('/vote?election=' + encodeURIComponent(cookie.electionId));
  }

  const admin = createAdminClient();

  // Confirm code is still unused
  const { data: codeRow } = await admin
    .from('invitation_codes')
    .select('id, status, election_id')
    .eq('code_hash', cookie.codeHash)
    .eq('election_id', cookie.electionId)
    .maybeSingle();

  if (!codeRow || codeRow.status !== 'unused') {
    redirect('/?error=' + encodeURIComponent('This invitation code is no longer valid. Please contact the election administrator.'));
  }

  const { data: election } = await admin
    .from('elections')
    .select('*')
    .eq('id', cookie.electionId)
    .maybeSingle();

  if (!election) {
    redirect('/?error=' + encodeURIComponent('Election not found.'));
  }

  const now = new Date();
  const starts = new Date(election.starts_at);
  const ends = new Date(election.ends_at);
  const canVote = election.status === 'active' && now >= starts && now <= ends;

  const { data: positions } = await admin
    .from('positions')
    .select('*')
    .eq('election_id', election.id)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  const { data: candidates } = await admin
    .from('candidates')
    .select('*')
    .eq('election_id', election.id)
    .eq('is_active', true)
    .order('full_name', { ascending: true });

  const positionsWithCandidates = (positions || []).map((p) => ({
    ...p,
    candidates: (candidates || []).filter((c) => c.position_id === p.id),
  }));

  return (
    <div className="min-h-screen bg-[#f6f9fc]">
      <PublicHeader />
      <main className="container-page py-8 sm:py-10">
        <div className="mx-auto max-w-4xl">
          <div className="mb-6">
            <p className="text-sm font-medium text-bemsa-green">Official BEMSA Ballot</p>
            <h1 className="mt-1 text-3xl font-bold text-navy-900">{election.title}</h1>
            {election.description && <p className="mt-2 text-slate-600">{election.description}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <StatusBadge status={election.status} />
              <span className="inline-flex items-center gap-1 text-slate-500"><Clock className="h-4 w-4" /> Ends {formatDateTime(election.ends_at)}</span>
            </div>
          </div>

          {!canVote && (
            <Alert type="warning" message={`Voting is not currently available for this election (status: ${election.status}). If you believe this is an error, contact the election administrator.`} />
          )}

          {canVote && positionsWithCandidates.length === 0 && (
            <Alert type="info" message="No positions have been configured for this election yet. Please contact the election administrator." />
          )}

          {canVote && positionsWithCandidates.length > 0 && (
            <>
              <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>Your code has been validated. Select one candidate per position, review your choices, then submit. <strong>You cannot change your vote after submission.</strong></p>
                </div>
              </div>
              <VoteBallotForm electionId={election.id} positions={positionsWithCandidates as any} />
            </>
          )}

          <div className="mt-6 text-sm">
            <Link href="/" className="text-slate-600 hover:text-navy-900">&larr; Back to home</Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
