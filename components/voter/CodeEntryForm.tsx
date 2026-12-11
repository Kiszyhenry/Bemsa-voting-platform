'use client';

import { useActionState } from 'react';
import { validateCodeAction, type CodeEntryState } from '@/app/actions/vote';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';
import { KeyRound } from 'lucide-react';

const initialState: CodeEntryState = {};

export function CodeEntryForm() {
  const [state, formAction] = useActionState(validateCodeAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert type="error" message={state.error} />}
      <div>
        <label htmlFor="code" className="label">Invitation code</label>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="code"
            name="code"
            required
            placeholder="BEMSA-XXXX-XXXX-XXXX"
            className="pl-10 uppercase tracking-wider"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">Codes are case-insensitive. Enter the code exactly as issued.</p>
      </div>
      <Button type="submit" className="w-full">Continue to ballot</Button>
    </form>
  );
}
