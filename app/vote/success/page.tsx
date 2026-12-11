import Link from 'next/link';
import { PublicHeader, PublicFooter } from '@/components/ui/PublicShell';
import { CheckCircle2, ShieldCheck, BarChart3 } from 'lucide-react';

export const metadata = { title: 'Vote Submitted' };

export default async function VoteSuccessPage({ searchParams }: { searchParams: Promise<{ receipt?: string }> }) {
  const sp = await searchParams;
  const receipt = sp.receipt;

  return (
    <div className="min-h-screen bg-[#f6f9fc]">
      <PublicHeader />
      <main className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-2xl">
          <div className="card p-8 text-center sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.16em] text-bemsa-green">Ballot recorded</p>
            <h1 className="mt-2 text-3xl font-bold text-navy-900">Thank you for voting</h1>
            <p className="mt-3 text-slate-600">
              Your ballot has been securely recorded. Your invitation code has been marked as used and cannot be used again.
            </p>

            {receipt ? (
              <div className="mx-auto mt-6 max-w-md rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ballot receipt reference</p>
                <p className="mt-2 break-all font-mono text-lg font-bold text-navy-900">{receipt}</p>
                <p className="mt-2 text-xs text-slate-500">Keep this reference for confirmation. It does not reveal your selections.</p>
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                No receipt reference was provided. If you reached this page after submitting, your vote may still have been recorded.
              </div>
            )}

            <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left text-sm text-emerald-900">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-medium">Your vote is private</p>
                  <p className="mt-1 text-emerald-800">Ballot selections are stored separately from invitation codes. This receipt confirms submission only and does not display your choices.</p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link href="/results" className="btn-primary"><BarChart3 className="h-4 w-4" /> View live progress</Link>
              <Link href="/" className="btn-outline">Back to home</Link>
            </div>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
