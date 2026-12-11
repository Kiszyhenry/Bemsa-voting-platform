'use client';

import { useActionState } from 'react';
import { generateCodesAction, type ActionState } from '@/app/actions/admin';
import { Input, Label } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { Copy, Download, KeyRound } from 'lucide-react';
import { useState } from 'react';

const initial: ActionState = {};

export function CodeGenerator({ electionId }: { electionId: string }) {
  const [state, formAction] = useActionState(generateCodesAction, initial);
  const [copied, setCopied] = useState(false);

  const downloadCsv = () => {
    if (!state.codes?.length) return;
    const header = 'invitation_code';
    const rows = state.codes.map((c) => `"${c}"`);
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bemsa-invitation-codes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyAll = async () => {
    if (!state.codes?.length) return;
    await navigator.clipboard.writeText(state.codes.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="card p-6">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-bemsa-greenLight p-3 text-bemsa-green">
          <KeyRound className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-navy-900">Generate invitation codes</h2>
          <p className="mt-1 text-sm text-slate-600">Create unique single-use codes for this election. Codes are hashed before storage.</p>
        </div>
      </div>

      <form action={formAction} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
        <input type="hidden" name="election_id" value={electionId} />
        <div className="w-full sm:max-w-xs">
          <Label htmlFor="count">Number of codes</Label>
          <Input id="count" name="count" type="number" min={1} max={500} defaultValue={10} required />
        </div>
        <SubmitButton pendingText="Generating...">Generate codes</SubmitButton>
      </form>

      <div className="mt-4 space-y-3">
        {state.error && <Alert type="error" message={state.error} />}
        {state.success && <Alert type="success" message={state.success} />}
      </div>

      {state.codes && state.codes.length > 0 && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-semibold text-amber-900">Save these codes now</p>
              <p className="mt-1 text-sm text-amber-800">
                Plaintext codes are <strong>not stored</strong> in the database and cannot be recovered after you leave this page. Export or copy them now and distribute one code per eligible voter.
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={copyAll} className="btn-outline !py-2">
                <Copy className="h-4 w-4" /> {copied ? 'Copied' : 'Copy'}
              </button>
              <button type="button" onClick={downloadCsv} className="btn-navy !py-2">
                <Download className="h-4 w-4" /> Download CSV
              </button>
            </div>
          </div>
          <div className="mt-4 max-h-64 overflow-auto rounded-lg border border-amber-200 bg-white p-3">
            <ul className="grid gap-1 font-mono text-sm text-navy-900 sm:grid-cols-2 lg:grid-cols-3">
              {state.codes.map((code) => (
                <li key={code} className="rounded bg-slate-50 px-2 py-1">{code}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
