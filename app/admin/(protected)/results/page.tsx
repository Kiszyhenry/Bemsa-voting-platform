import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/guard';
import { createClient } from '@/lib/supabase/server';
import { Alert } from '@/components/ui/Alert';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, percent } from '@/lib/utils';
import { ResultsChart } from '@/components/charts/ResultsChart';
import type { ElectionResults } from '@/types/db';

export const dynamic = 'force-dynamic';

export default async function AdminResultsPage({ searchParams }: { searchParams: Promise<{ election?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const supabase = await createClient();

  const { data: elections } = await supabase.from('elections').select('id,title,status').order('created_at', { ascending: false });
  const selectedId = sp.election || elections?.[0]?.id || '';

  let results: ElectionResults | null = null;
  let error: string | null = null;
  if (selectedId) {
    const { data, error: rpcError } = await supabase.rpc('get_election_results', { p_election_id: selectedId });
    if (rpcError) error = rpcError.message;
    else results = data as unknown as ElectionResults;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-bemsa-green">Election management</p>
        <h1 className="mt-1 text-3xl font-bold text-navy-900">Results &amp; analytics</h1>
        <p className="mt-2 text-sm text-slate-600">Aggregate voting statistics by position. Individual ballot choices are not accessible.</p>
      </div>

      <div className="card p-4">
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="election">Election</label>
            <select id="election" name="election" defaultValue={selectedId} className="input">
              {(elections || []).map((e) => <option key={e.id} value={e.id}>{e.title} ({e.status})</option>)}
              {!elections?.length && <option value="">No elections</option>}
            </select>
          </div>
          <button className="btn-outline" type="submit">Load results</button>
          {selectedId && <Link href={`/results?election=${selectedId}`} className="btn-navy" target="_blank">Open public view</Link>}
        </form>
      </div>

      {error && <Alert type="error" message={error} />}

      {!selectedId && <Alert type="info" message="Create an election to see results." />}

      {results && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-5"><p className="text-sm text-slate-500">Total ballots</p><p className="mt-2 text-3xl font-bold text-navy-900">{results.total_ballots}</p></div>
            <div className="card p-5"><p className="text-sm text-slate-500">Codes used / generated</p><p className="mt-2 text-3xl font-bold text-navy-900">{results.used_codes} / {results.total_codes}</p></div>
            <div className="card p-5"><p className="text-sm text-slate-500">Participation</p><p className="mt-2 text-3xl font-bold text-navy-900">{percent(results.used_codes, results.total_codes)}%</p></div>
          </div>

          <div className="card p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-navy-900">{results.election.title}</h2>
              <StatusBadge status={results.election.status} />
              <StatusBadge status={results.election.results_visibility} />
            </div>
            <p className="mt-1 text-sm text-slate-500">{formatDateTime(results.election.starts_at)} — {formatDateTime(results.election.ends_at)}</p>
          </div>

          {results.positions.map((pos) => {
            const total = pos.total_votes || 0;
            const chartData = [
              ...pos.candidates.map((c) => ({ name: c.candidate_name, votes: Number(c.vote_count) })),
              ...(pos.allow_abstention ? [{ name: 'Abstain', votes: Number(pos.abstain_count) }] : []),
            ];
            return (
              <section key={pos.position_id} className="card p-6">
                <h3 className="text-lg font-semibold text-navy-900">{pos.position_title}</h3>
                <p className="text-sm text-slate-500">{total} total vote(s)</p>
                <div className="mt-5 grid gap-6 lg:grid-cols-2">
                  <ResultsChart data={chartData} />
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="text-left text-slate-500">
                        <tr><th className="py-2 pr-3">Candidate</th><th className="py-2 pr-3">Votes</th><th className="py-2">%</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pos.candidates.map((c) => (
                          <tr key={c.candidate_id || c.candidate_name}>
                            <td className="py-2 pr-3 font-medium text-navy-900">{c.candidate_name}</td>
                            <td className="py-2 pr-3">{Number(c.vote_count)}</td>
                            <td className="py-2">{percent(Number(c.vote_count), total)}%</td>
                          </tr>
                        ))}
                        {pos.allow_abstention && (
                          <tr>
                            <td className="py-2 pr-3 font-medium text-slate-700">Abstain</td>
                            <td className="py-2 pr-3">{Number(pos.abstain_count)}</td>
                            <td className="py-2">{percent(Number(pos.abstain_count), total)}%</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
