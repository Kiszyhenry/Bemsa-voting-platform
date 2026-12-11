import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/guard';
import { ElectionForm } from '@/components/admin/ElectionForm';
import { ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function NewElectionPage() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/elections" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-navy-900"><ArrowLeft className="h-4 w-4" /> Back to elections</Link>
        <h1 className="mt-3 text-3xl font-bold text-navy-900">Create election</h1>
        <p className="mt-2 text-sm text-slate-600">Set up a new BEMSA election, timeline, and result visibility.</p>
      </div>
      <div className="card max-w-3xl p-6">
        <ElectionForm />
      </div>
    </div>
  );
}
