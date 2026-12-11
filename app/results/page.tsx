import Link from 'next/link';
import { PublicHeader, PublicFooter } from '@/components/ui/PublicShell';
import { createClient } from '@/lib/supabase/server';
import { Alert } from '@/components/ui/Alert';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, percent } from '@/lib/utils';
import { ResultsChart } from '@/components/charts/ResultsChart';
import { BarChart3, Users, Vote, Info } from 'lucide-react';
import type { ElectionResults } from '@/types/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Live Progress' };

export default async function PublicResultsPage({ searchParams }: { searchParams: Promise<{ election?: string }> }) {
  const sp = await searchParams;
  const envOk = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('YOUR_PROJECT_REF');

  if (!envOk) {
    return (
      <div className="min-h-screen bg-[#f6f9fc]">
        <PublicHeader />
        <main className="container-page py-10">
          <h1 className="text-3xl font-bold text-navy-900">Election Progress</h1>
          <div className="mt-6"><Alert type="warning" message="Supabase is not configured yet. Add environment variables and run migrations to enable live results." /></div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  // Use anon server client for public reads (RLS applies). For election list we can use anon.
  const supabase = await createClient();
  const { data: elections } = await supabase
    .from('elections')
    .select('id,title,status,results_visibility,starts_at,ends_at')
    .order('created_at', { ascending: false });

  const visibleElections = (elections || []).filter((e) => {
    if (e.results_visibility === 'hidden') return false;
    if (e.results_visibility === 'published' && e.status !== 'completed') return false;
    return true;
  });

  const selectedId = sp.election && visibleElections.some((e) => e.id === sp.election)
    ? sp.election
    : (visibleElections.find((e) => e.status === 'active') || visibleElections[0])?.id || '';

  let results: ElectionResults | null = null;
  let error: string | null = null;

  if (selectedId) {
    const { data, error: rpcError } = await supabase.rpc('get_election_results', { p_election_id: selectedId });
    if (rpcError) error = rpcError.message;
    else results = data as unknown as ElectionResults;
  }

  return (
    <div className="min-h-screen bg-[#f6f9fc]">
      <PublicHeader />
      <main className="container-page py-8 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-bemsa-green">Public aggregate results</p>
            <h1 className="mt-1 text-3xl font-bold text-navy-900">Election Progress</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">Live aggregate voting progress for BEMSA elections. Individual ballot choices are never displayed.</p>
          </div>
          <Link href="/" className="btn-outline">Enter voting code</Link>
        </div>

        <div className="mt-6 card p-4">
          <form className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="label" htmlFor="election">Election</label>
              <select id="election" name="election" defaultValue={selectedId} className="input">
                {visibleElections.map((e) => (
                  <option key={e.id} value={e.id}>{e.title} ({e.status})</option>
                ))}
                {visibleElections.length === 0 && <option value="">No public results available</option>}
              </select>
            </div>
            <button className="btn-navy" type="submit">View</button>
          </form>
        </div>

        {error && <div className="mt-6"><Alert type="error" message={error} /></div>}

        {!selectedId && !error && (
          <div className="mt-6 card p-10 text-center">
            <BarChart3 className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-lg font-semibold text-navy-900">No public results yet</h2>
            <p className="mt-1 text-sm text-slate-500">Results will appear here when an election administrator makes them visible.</p>
          </div>
        )}

        {results && (
          <div className="mt-6 space-y-6">
            <div className="card p-6">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-bold text-navy-900">{results.election.title}</h2>
                    <StatusBadge status={results.election.status} />
                  </div>
                  {results.election.description && <p className="mt-2 text-slate-600">{results.election.description}</p>}
                  <p className="mt-2 text-sm text-slate-500">{formatDateTime(results.election.starts_at)} — {formatDateTime(results.election.ends_at)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <div className="flex items-center gap-2"><Info className="h-4 w-4 text-bemsa-green" />Aggregate results only</div>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-sm text-slate-500"><Vote className="h-4 w-4" />Total ballots submitted</div>
                  <p className="mt-2 text-3xl font-bold text-navy-900">{results.total_ballots}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-sm text-slate-500"><Users className="h-4 w-4" />Codes used</div>
                  <p className="mt-2 text-3xl font-bold text-navy-900">{results.used_codes}</p>
                  <p className="text-xs text-slate-500">of {results.total_codes} generated</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-sm text-slate-500"><BarChart3 className="h-4 w-4" />Participation</div>
                  <p className="mt-2 text-3xl font-bold text-navy-900">{percent(results.used_codes, results.total_codes)}%</p>
                  <p className="text-xs text-slate-500">based on used invitation codes</p>
                </div>
              </div>
            </div>

            {results.positions.map((pos) => {
              const total = pos.total_votes || 0;
              const chartData = [
                ...pos.candidates.map((c) => ({ name: c.candidate_name, votes: Number(c.vote_count) })),
                ...(pos.allow_abstention ? [{ name: 'Abstain', votes: Number(pos.abstain_count) }] : []),
              ];
              return (
                <section key={pos.position_id} className="card p-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-navy-900">{pos.position_title}</h3>
                      <p className="text-sm text-slate-500">{total} total vote(s) recorded for this position</p>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-6 lg:grid-cols-2">
                    <div>
                      <ResultsChart data={chartData} />
                    </div>
                    <div className="space-y-3">
                      {pos.candidates.map((c) => {
                        const votes = Number(c.vote_count);
                        const pct = percent(votes, total);
                        return (
                          <div key={c.candidate_id || c.candidate_name} className="rounded-lg border border-slate-200 p-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-medium text-navy-900">{c.candidate_name}</p>
                                <p className="text-xs text-slate-500">{[c.department, c.level].filter(Boolean).join(' • ') || 'Candidate'}</p>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-navy-900">{votes}</p>
                                <p className="text-xs text-slate-500">{pct}%</p>
                              </div>
                            </div>
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                              <div className="h-full rounded-full bg-bemsa-green" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                      {pos.allow_abstention && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-medium text-navy-900">Abstentions</p>
                            <div className="text-right">
                              <p className="font-semibold text-navy-900">{Number(pos.abstain_count)}</p>
                              <p className="text-xs text-slate-500">{percent(Number(pos.abstain_count), total)}%</p>
                            </div>
                          </div>
                        </div>
                      )}
                      {pos.candidates.length === 0 && <p className="text-sm text-slate-500">No candidates for this position.</p>}
                    </div>
                  </div>
                </section>
              );
            })}

            {results.positions.length === 0 && <Alert type="info" message="No positions have been configured for this election yet." />}

            <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-500">
              <strong className="text-slate-700">Privacy notice:</strong> This page shows aggregate vote totals only. Individual ballot selections are not displayed. In small elections, timing or small group sizes may allow inference about how someone voted; this platform is designed to protect ballot privacy but does not claim guaranteed anonymity.
            </div>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
