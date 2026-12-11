import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/guard';
import { createClient } from '@/lib/supabase/server';
import { StatusBadge } from '@/components/ui/StatusBadge';

import { formatDateTime } from '@/lib/utils';
import { CodeGenerator } from '@/components/admin/CodeGenerator';
import { revokeCodeAction } from '@/app/actions/admin';
import { DeleteButton } from '@/components/admin/DeleteButton';
import { KeyRound } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function CodesPage({ searchParams }: { searchParams: Promise<{ election?: string; status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const supabase = await createClient();

  const { data: elections } = await supabase.from('elections').select('id,title,status').order('created_at', { ascending: false });
  const selectedElectionId = sp.election || elections?.[0]?.id || '';
  const statusFilter = sp.status || '';

  let query = supabase.from('invitation_codes').select('id, election_id, code_prefix, code_last4, status, batch_id, created_at, used_at, revoked_at').order('created_at', { ascending: false }).limit(200);
  if (selectedElectionId) query = query.eq('election_id', selectedElectionId);
  if (statusFilter) query = query.eq('status', statusFilter);
  const { data: codes } = selectedElectionId ? await query : { data: [] as any[] };

  const selectedElection = elections?.find((e) => e.id === selectedElectionId) || null;
  const counts = {
    total: codes?.length || 0,
    unused: (codes || []).filter((c: any) => c.status === 'unused').length,
    used: (codes || []).filter((c: any) => c.status === 'used').length,
    revoked: (codes || []).filter((c: any) => c.status === 'revoked').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-bemsa-green">Election management</p>
          <h1 className="mt-1 text-3xl font-bold text-navy-900">Invitation codes</h1>
          <p className="mt-2 text-sm text-slate-600">Generate secure single-use voting codes and manage their status.</p>
        </div>
        {selectedElectionId && <Link href={`/admin/elections/${selectedElectionId}`} className="btn-outline">Manage election</Link>}
      </div>

      {!elections?.length ? (
        <div className="card p-8 text-center">
          <KeyRound className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-lg font-semibold text-navy-900">No election found</h2>
          <p className="mt-1 text-sm text-slate-500">Create an election first before generating invitation codes.</p>
          <Link href="/admin/elections/new" className="btn-primary mt-4">Create election</Link>
        </div>
      ) : (
        <>
          <div className="card p-4">
            <form className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end">
              <div>
                <label className="label" htmlFor="election">Election</label>
                <select id="election" name="election" defaultValue={selectedElectionId} className="input">
                  {elections.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="status">Status filter</label>
                <select id="status" name="status" defaultValue={statusFilter} className="input">
                  <option value="">All statuses</option>
                  <option value="unused">Unused</option>
                  <option value="used">Used</option>
                  <option value="revoked">Revoked</option>
                </select>
              </div>
              <button type="submit" className="btn-outline">Apply</button>
            </form>
            {selectedElection && (
              <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                <span>Selected:</span>
                <span className="font-medium text-navy-900">{selectedElection.title}</span>
                <StatusBadge status={selectedElection.status} />
              </div>
            )}
          </div>

          <CodeGenerator electionId={selectedElectionId} />

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="card p-4"><p className="text-sm text-slate-500">Shown (max 200)</p><p className="mt-1 text-2xl font-bold text-navy-900">{counts.total}</p></div>
            <div className="card p-4"><p className="text-sm text-slate-500">Unused</p><p className="mt-1 text-2xl font-bold text-blue-700">{counts.unused}</p></div>
            <div className="card p-4"><p className="text-sm text-slate-500">Used</p><p className="mt-1 text-2xl font-bold text-green-700">{counts.used}</p></div>
            <div className="card p-4"><p className="text-sm text-slate-500">Revoked</p><p className="mt-1 text-2xl font-bold text-red-700">{counts.revoked}</p></div>
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-lg font-semibold text-navy-900">Generated codes</h2>
              <p className="mt-1 text-sm text-slate-600">Plaintext codes are never stored. Only masked prefixes/suffixes are shown here.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Code (masked)</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                    <th className="px-4 py-3 font-semibold">Used at</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(codes || []).map((c: any) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-navy-900">{c.code_prefix}••••-{c.code_last4}</td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(c.created_at)}</td>
                      <td className="px-4 py-3 text-slate-600">{c.used_at ? formatDateTime(c.used_at) : '—'}</td>
                      <td className="px-4 py-3">
                        {c.status === 'unused' ? (
                          <form action={revokeCodeAction}>
                            <input type="hidden" name="id" value={c.id} />
                            <input type="hidden" name="election_id" value={selectedElectionId} />
                            <DeleteButton label="Revoke" confirmMessage="Revoke this unused code? It will no longer be usable." />
                          </form>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!codes?.length && (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">No codes found for this filter.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
