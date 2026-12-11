'use client';

import { useActionState } from 'react';
import Image from 'next/image';
import { createCandidateAction, updateCandidateAction, deleteCandidateAction, type ActionState } from '@/app/actions/admin';
import { Input, Label, Textarea, Select } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { DeleteButton } from '@/components/admin/DeleteButton';
import { User, Pencil, X } from 'lucide-react';

type Position = { id: string; title: string };
type Candidate = {
  id: string;
  election_id: string;
  position_id: string;
  full_name: string;
  department: string | null;
  level: string | null;
  photo_url: string | null;
  details: string | null;
  is_active: boolean;
  positions?: { title: string } | null;
};

const initial: ActionState = {};

export function CandidateManager({ electionId, positions, candidates, editId }: { electionId: string; positions: Position[]; candidates: Candidate[]; editId?: string }) {
  const editing = candidates.find((c) => c.id === editId) || null;
  const [createState, createAction] = useActionState(createCandidateAction, initial);
  const [updateState, updateAction] = useActionState(updateCandidateAction, initial);

  const formKey = editing ? `edit-${editing.id}` : 'create';

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
      <div className="card p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-navy-900">{editing ? 'Edit candidate' : 'Add candidate'}</h2>
            <p className="mt-1 text-sm text-slate-600">{editing ? 'Update candidate details or photo.' : 'Register a new candidate for a position.'}</p>
          </div>
          {editing ? (
            <a href={`/admin/candidates?election=${electionId}`} className="btn-outline !px-3 !py-2"><X className="h-4 w-4" /> Cancel</a>
          ) : null}
        </div>

        <form key={formKey} action={editing ? updateAction : createAction} className="mt-5 space-y-4">
          {(editing ? updateState.error : createState.error) && <Alert type="error" message={(editing ? updateState.error : createState.error)!} />}
          {(editing ? updateState.success : createState.success) && <Alert type="success" message={(editing ? updateState.success : createState.success)!} />}

          <input type="hidden" name="election_id" value={electionId} />
          {editing && <input type="hidden" name="id" value={editing.id} />}
          {editing && <input type="hidden" name="existing_photo_url" value={editing.photo_url || ''} />}
          {editing && <input type="hidden" name="existing_is_active" value={String(editing.is_active)} />}

          <div>
            <Label htmlFor="position_id">Position</Label>
            <Select id="position_id" name="position_id" required defaultValue={editing?.position_id || ''} disabled={positions.length === 0}>
              <option value="" disabled>Select a position</option>
              {positions.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="full_name">Full name</Label>
            <Input id="full_name" name="full_name" required defaultValue={editing?.full_name || ''} placeholder="Candidate full name" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="department">Department</Label>
              <Input id="department" name="department" defaultValue={editing?.department || ''} placeholder="e.g. Medicine" />
            </div>
            <div>
              <Label htmlFor="level">Level</Label>
              <Input id="level" name="level" defaultValue={editing?.level || ''} placeholder="e.g. 500L" />
            </div>
          </div>
          <div>
            <Label htmlFor="details">Details (optional)</Label>
            <Textarea id="details" name="details" defaultValue={editing?.details || ''} placeholder="Short bio, manifesto summary, or relevant details" />
          </div>
          <div>
            <Label htmlFor="photo">Photograph {editing ? '(leave empty to keep current)' : '(optional)'}</Label>
            <Input id="photo" name="photo" type="file" accept="image/*" />
            <p className="mt-1 text-xs text-slate-500">JPG/PNG/WebP, max 5MB. Uploaded to Supabase Storage.</p>
          </div>
          {editing && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="is_active" value="false" defaultChecked={!editing.is_active} onChange={() => {}} className="hidden" />
              <span className="text-xs text-slate-500">Use the delete/deactivate action in the list to remove a candidate from the ballot.</span>
            </label>
          )}
          <SubmitButton pendingText={editing ? 'Saving...' : 'Adding...'}>{editing ? 'Save candidate' : 'Add candidate'}</SubmitButton>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-navy-900">Registered candidates</h2>
          <p className="mt-1 text-sm text-slate-600">{candidates.length} candidate(s) in this election.</p>
        </div>
        <div className="divide-y divide-slate-100">
          {candidates.map((c) => (
            <div key={c.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                {c.photo_url ? (
                  <Image src={c.photo_url} alt={c.full_name} width={56} height={56} className="h-14 w-14 rounded-xl object-cover bg-slate-100" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-navy-100 text-navy-700">
                    <User className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy-900">{c.full_name}</p>
                    {!c.is_active && <span className="badge bg-slate-100 text-slate-600">Inactive</span>}
                  </div>
                  <p className="text-sm text-slate-600">{(c.positions as any)?.title || 'Position'}{c.department ? ` • ${c.department}` : ''}{c.level ? ` • ${c.level}` : ''}</p>
                  {c.details && <p className="mt-1 text-xs text-slate-500 line-clamp-2">{c.details}</p>}
                </div>
              </div>
              <div className="flex items-center gap-3 sm:shrink-0">
                <a href={`/admin/candidates?election=${electionId}&edit=${c.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-bemsa-green hover:underline"><Pencil className="h-3.5 w-3.5" /> Edit</a>
                <form action={deleteCandidateAction}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="election_id" value={electionId} />
                  <DeleteButton label="Remove" confirmMessage="Remove this candidate? If ballots already exist, the candidate will be deactivated instead of deleted." />
                </form>
              </div>
            </div>
          ))}
          {candidates.length === 0 && (
            <div className="p-10 text-center text-sm text-slate-500">No candidates registered for this election yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
