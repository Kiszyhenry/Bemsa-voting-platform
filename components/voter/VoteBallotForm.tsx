'use client';

import { useMemo, useState } from 'react';
import { useActionState } from 'react';
import Image from 'next/image';
import { submitBallotAction, type SubmitState } from '@/app/actions/submit';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { User, CheckCircle2, ArrowLeft, Send } from 'lucide-react';
import { cn } from '@/lib/utils';

type Candidate = {
  id: string;
  full_name: string;
  department: string | null;
  level: string | null;
  photo_url: string | null;
  details: string | null;
};
type Position = {
  id: string;
  title: string;
  allow_abstention: boolean;
  sort_order: number;
  candidates: Candidate[];
};

const initial: SubmitState = {};

export function VoteBallotForm({ electionId: _electionId, positions }: { electionId: string; positions: Position[] }) {
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [review, setReview] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [state, formAction] = useActionState(submitBallotAction, initial);

  const selectionList = useMemo(() => {
    return positions.map((p) => ({
      position_id: p.id,
      candidate_id: selections[p.id] === '__abstain__' ? null : (selections[p.id] || null),
    }));
  }, [positions, selections]);

  function handleReview(e: React.FormEvent) {
    e.preventDefault();
    setLocalError(null);
    for (const p of positions) {
      const v = selections[p.id];
      if (!v) {
        setLocalError(`Please make a selection for "${p.title}".`);
        return;
      }
      if (v === '__abstain__' && !p.allow_abstention) {
        setLocalError(`Abstention is not allowed for "${p.title}".`);
        return;
      }
    }
    setReview(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const selectedLabel = (p: Position) => {
    const v = selections[p.id];
    if (!v) return 'No selection';
    if (v === '__abstain__') return 'Abstain';
    return p.candidates.find((c) => c.id === v)?.full_name || 'Unknown candidate';
  };

  if (review) {
    return (
      <div className="space-y-6">
        {state.error && <Alert type="error" message={state.error} />}
        {localError && <Alert type="error" message={localError} />}

        <div className="card p-6">
          <h2 className="text-xl font-bold text-navy-900">Review your ballot</h2>
          <p className="mt-2 text-sm text-slate-600">Please confirm your selections carefully. <strong>Once submitted, your vote cannot be changed.</strong></p>

          <div className="mt-6 space-y-4">
            {positions.map((p) => {
              const v = selections[p.id];
              const candidate = v && v !== '__abstain__' ? p.candidates.find((c) => c.id === v) : null;
              return (
                <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{p.title}</p>
                  <div className="mt-2 flex items-center gap-3">
                    {candidate?.photo_url ? (
                      <Image src={candidate.photo_url} alt={candidate.full_name} width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-navy-100 text-navy-700">
                        <User className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-navy-900">{selectedLabel(p)}</p>
                      {candidate && <p className="text-xs text-slate-500">{[candidate.department, candidate.level].filter(Boolean).join(' • ')}</p>}
                      {v === '__abstain__' && <p className="text-xs text-slate-500">You chose to abstain for this position.</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Final confirmation:</strong> By submitting this ballot, you confirm that your selections are correct. Your vote will be recorded securely and cannot be changed or withdrawn after submission.
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={() => setReview(false)} className="btn-outline">
            <ArrowLeft className="h-4 w-4" /> Go back and edit
          </button>
          <form action={formAction}>
            <input type="hidden" name="selections" value={JSON.stringify(selectionList)} />
            <SubmitButton pendingText="Submitting ballot...">
              <Send className="h-4 w-4" /> Confirm and submit ballot
            </SubmitButton>
          </form>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleReview} className="space-y-6">
      {localError && <Alert type="error" message={localError} />}
      {state.error && <Alert type="error" message={state.error} />}

      {positions.map((position, index) => (
        <section key={position.id} className="card p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-bemsa-green">Position {index + 1}</p>
              <h2 className="mt-1 text-xl font-bold text-navy-900">{position.title}</h2>
              <p className="mt-1 text-sm text-slate-600">Select one candidate{position.allow_abstention ? ' or abstain' : ''}.</p>
            </div>
            {selections[position.id] && <CheckCircle2 className="h-5 w-5 shrink-0 text-bemsa-green" />}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {position.candidates.map((candidate) => {
              const selected = selections[position.id] === candidate.id;
              return (
                <label
                  key={candidate.id}
                  className={cn(
                    'relative flex cursor-pointer gap-4 rounded-xl border p-4 transition-all',
                    selected ? 'border-bemsa-green bg-bemsa-greenLight ring-2 ring-bemsa-green/20' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  )}
                >
                  <input
                    type="radio"
                    name={`position_${position.id}`}
                    value={candidate.id}
                    checked={selected}
                    onChange={() => setSelections((s) => ({ ...s, [position.id]: candidate.id }))}
                    className="mt-1 h-4 w-4 border-slate-300 text-bemsa-green focus:ring-bemsa-green"
                  />
                  <div className="flex min-w-0 items-start gap-3">
                    {candidate.photo_url ? (
                      <Image src={candidate.photo_url} alt={candidate.full_name} width={64} height={64} className="h-16 w-16 shrink-0 rounded-xl object-cover bg-slate-100" />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-navy-100 text-navy-700">
                        <User className="h-7 w-7" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-navy-900">{candidate.full_name}</p>
                      <p className="text-sm text-slate-600">{[candidate.department, candidate.level].filter(Boolean).join(' • ') || 'BEMSA member'}</p>
                      {candidate.details && <p className="mt-1 text-xs text-slate-500 line-clamp-2">{candidate.details}</p>}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          {position.candidates.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">No candidates have been added for this position yet.</p>
          )}

          {position.allow_abstention && (
            <label className={cn('mt-3 flex cursor-pointer items-center gap-3 rounded-xl border p-4', selections[position.id] === '__abstain__' ? 'border-amber-400 bg-amber-50' : 'border-slate-200 hover:bg-slate-50')}>
              <input
                type="radio"
                name={`position_${position.id}`}
                value="__abstain__"
                checked={selections[position.id] === '__abstain__'}
                onChange={() => setSelections((s) => ({ ...s, [position.id]: '__abstain__' }))}
                className="h-4 w-4 border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              <div>
                <p className="font-medium text-navy-900">Abstain</p>
                <p className="text-xs text-slate-500">I choose not to vote for this position.</p>
              </div>
            </label>
          )}
        </section>
      ))}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">You will review your selections before final submission.</p>
        <button type="submit" className="btn-primary">
          Review ballot <CheckCircle2 className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}

