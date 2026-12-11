import { requireAdmin } from '@/lib/auth/guard';
import { createClient } from '@/lib/supabase/server';
import { formatDateTime } from '@/lib/utils';
import { Alert } from '@/components/ui/Alert';

export const dynamic = 'force-dynamic';

export default async function AuditLogsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: logs, error } = await supabase
    .from('audit_logs')
    .select('id, action, entity_type, entity_id, metadata, created_at, profiles(full_name)')
    .order('created_at', { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-bemsa-green">Election management</p>
        <h1 className="mt-1 text-3xl font-bold text-navy-900">Audit logs</h1>
        <p className="mt-2 text-sm text-slate-600">Administrative activity log for accountability. This log does not contain ballot selections.</p>
      </div>

      {error && <Alert type="error" message={`Failed to load audit logs: ${error.message}`} />}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
                <th className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(logs || []).map((log: any) => (
                <tr key={log.id} className="hover:bg-slate-50/70 align-top">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDateTime(log.created_at)}</td>
                  <td className="px-4 py-3 text-slate-700">{(log.profiles as any)?.full_name || 'Administrator'}</td>
                  <td className="px-4 py-3 font-medium text-navy-900">{formatAction(log.action)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{log.entity_type}</div>
                    {log.entity_id && <div className="font-mono text-xs text-slate-400">{log.entity_id}</div>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    <pre className="whitespace-pre-wrap break-words font-sans">{summarizeMetadata(log.metadata)}</pre>
                  </td>
                </tr>
              ))}
              {!logs?.length && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">No audit logs yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function formatAction(action: string) {
  return action.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}

function summarizeMetadata(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object') return '—';
  const entries = Object.entries(metadata as Record<string, unknown>);
  if (entries.length === 0) return '—';
  return entries.map(([k, v]) => `${k}: ${String(v)}`).join('\n');
}
