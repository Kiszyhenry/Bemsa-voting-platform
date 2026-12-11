'use client';

import { useActionState } from 'react';
import { loginAction, type ActionState } from '@/app/actions/auth';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';
import { Mail, Lock } from 'lucide-react';

const initial: ActionState = {};

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [state, formAction] = useActionState(loginAction, initial);
  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert type="error" message={state.error} />}
      <input type="hidden" name="next" value={nextPath || '/admin/dashboard'} />
      <div>
        <Label htmlFor="email">Email address</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input id="email" name="email" type="email" required placeholder="admin@bemsa.org" className="pl-10" autoComplete="email" />
        </div>
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input id="password" name="password" type="password" required placeholder="Enter your password" className="pl-10" autoComplete="current-password" />
        </div>
      </div>
      <Button type="submit" className="w-full">Sign in to dashboard</Button>
    </form>
  );
}
