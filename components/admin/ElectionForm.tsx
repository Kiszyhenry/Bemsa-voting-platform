'use client';

import { useActionState } from 'react';
import { createElectionAction, updateElectionAction, type ActionState } from '@/app/actions/admin';
import { Input, Label, Textarea, Select } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { Election } from '@/types/db';

const initial: ActionState = {};

function toLocalInput(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ElectionForm({ election }: { election?: Election }) {
  const action = election ? updateElectionAction : createElectionAction;
  const [state, formAction] = useActionState(action, initial);

  return (
    <form action={formAction} className="space-y-5">
      {state.error && <Alert type="error" message={state.error} />}
      {state.success && <Alert type="success" message={state.success} />}
      {election && <input type="hidden" name="id" value={election.id} />}

      <div>
        <Label htmlFor="title">Election title</Label>
        <Input id="title" name="title" required defaultValue={election?.title || ''} placeholder="e.g. BEMSA Executive Elections 2026" />
      </div>

      <div>
        <Label htmlFor="description">Description (optional)</Label>
        <Textarea id="description" name="description" defaultValue={election?.description || ''} placeholder="Brief description of the election..." />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="starts_at">Start date &amp; time</Label>
          <Input id="starts_at" name="starts_at" type="datetime-local" required defaultValue={toLocalInput(election?.starts_at)} />
        </div>
        <div>
          <Label htmlFor="ends_at">End date &amp; time</Label>
          <Input id="ends_at" name="ends_at" type="datetime-local" required defaultValue={toLocalInput(election?.ends_at)} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="results_visibility">Results visibility</Label>
          <Select id="results_visibility" name="results_visibility" defaultValue={election?.results_visibility || 'live'}>
            <option value="live">Public live progress (aggregate)</option>
            <option value="hidden">Hidden until published</option>
            <option value="published">Published (after close)</option>
          </Select>
          <p className="mt-1 text-xs text-slate-500">Public view shows aggregate totals only, never individual ballot choices.</p>
        </div>
        {election && (
          <div>
            <Label htmlFor="status">Election status</Label>
            <Select id="status" name="status" defaultValue={election.status}>
              <option value="upcoming">Upcoming</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="completed">Completed</option>
            </Select>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <SubmitButton>{election ? 'Save changes' : 'Create election'}</SubmitButton>
      </div>
    </form>
  );
}
