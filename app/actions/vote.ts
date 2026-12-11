'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';
import { hashInvitationCode, normalizeCode } from '@/lib/voting/codes';
import { codeSchema } from '@/lib/voting/validate';
import { safeErrorMessage } from '@/lib/utils';

export type CodeEntryState = { error?: string };

export async function validateCodeAction(_prev: CodeEntryState, formData: FormData): Promise<CodeEntryState> {
  const raw = String(formData.get('code') || '');
  const parsed = codeSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Enter a valid invitation code.' };
  }
  const code = normalizeCode(parsed.data);

  try {
    const codeHash = hashInvitationCode(code);
    const admin = createAdminClient();

    const { data, error } = await admin.rpc('validate_invitation_code', { p_code_hash: codeHash });
    if (error) {
      return { error: 'Unable to validate code right now. Please confirm the database migrations have been run.' };
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      const { data: existing } = await admin
        .from('invitation_codes')
        .select('status')
        .eq('code_hash', codeHash)
        .maybeSingle();
      if (existing) {
        if (existing.status === 'used') return { error: 'This invitation code has already been used.' };
        if (existing.status === 'revoked') return { error: 'This invitation code has been revoked.' };
        if (existing.status === 'expired') return { error: 'This invitation code has expired.' };
      }
      return { error: 'Invalid invitation code. Please check and try again.' };
    }

    const electionStatus = row.election_status as string;
    const startsAt = new Date(row.starts_at as string);
    const endsAt = new Date(row.ends_at as string);
    const now = new Date();

    if (electionStatus === 'suspended') return { error: 'This election is currently suspended. Please contact the election administrator.' };
    if (electionStatus === 'completed') return { error: 'This election has already been completed.' };
    if (electionStatus !== 'active') return { error: 'This election is not active yet.' };
    if (now < startsAt) return { error: 'Voting has not started yet. Please check the election start time.' };
    if (now > endsAt) return { error: 'Voting has ended for this election.' };

    const payload = {
      codeHash,
      electionId: row.election_id as string,
      codeId: row.code_id as string,
      validatedAt: Date.now(),
    };
    const cookieStore = await cookies();
    cookieStore.set('bemsa_vote', JSON.stringify(payload), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 30,
    });

    redirect(`/vote?election=${encodeURIComponent(row.election_id as string)}`);
  } catch (err) {
    if (err && typeof err === 'object' && 'digest' in err && String((err as { digest?: string }).digest).startsWith('NEXT_REDIRECT')) {
      throw err;
    }
    return { error: safeErrorMessage(err, 'Unable to validate code. Please try again.') };
  }
}
