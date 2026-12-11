'use client';

import { useActionState } from 'react';
import { createPositionAction, type ActionState } from '@/app/actions/admin';
import { Input, Label } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { Plus } from 'lucide-react';

const initial: ActionState = {};

export function PositionForm({ electionId, nextSortOrder }: { electionId: string; nextSortOrder: number }) {
  const [state, formAction] = useActionState(createPositionAction, initial);
  return (
    <form action={formAction} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
      {state.error && <Alert type="error" message={state.error} />}
      {state.success && <Alert type="success" message={state.success} />}
      <input type="hidden" name="election_id" value={electionId} />
      <div>
        <Label htmlFor="pos_title">New position title</Label>
        <Input id="pos_title" name="title" placeholder="e.g. President" required />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="sort_order">Sort order</Label>
          <Input id="sort_order" name="sort_order" type="number" min={0} defaultValue={nextSortOrder} />
        </div>
        <label className="mt-7 flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="allow_abstention" className="h-4 w-4 rounded border-slate-300 text-bemsa-green focus:ring-bemsa-green" />
          Allow abstention
        </label>
      </div>
      <SubmitButton variant="outline"><Plus className="h-4 w-4" /> Add position</SubmitButton>
    </form>
  );
}
