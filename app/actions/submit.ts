'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { generateReceiptNumber } from '@/lib/voting/codes';
import { submitBallotSchema } from '@/lib/voting/validate';
import { safeErrorMessage } from '@/lib/utils';

export type SubmitState = { error?: string };

type VoteCookie = { codeHash: string; electionId: string; codeId: string; validatedAt: number };

async function getVoteCookie(): Promise<VoteCookie | null> {
  const store = await cookies();
  const raw = store.get('bemsa_vote')?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as VoteCookie;
    if (!parsed.codeHash || !parsed.electionId) return null;
    // expire after 30 minutes
    if (Date.now() - (parsed.validatedAt || 0) > 30 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function submitBallotAction(_prev: SubmitState, formData: FormData): Promise<SubmitState> {
  try {
    const cookie = await getVoteCookie();
    if (!cookie) {
      return { error: 'Your voting session has expired or is invalid. Please enter your invitation code again.' };
    }

    const electionId = cookie.electionId;
    const selectionsJson = String(formData.get('selections') || '[]');
    let selections: unknown;
    try {
      selections = JSON.parse(selectionsJson);
    } catch {
      return { error: 'Invalid ballot data. Please try again.' };
    }

    const parsed = submitBallotSchema.safeParse({
      code: 'BEMSA-PLACEHOLDER', // not used; we use hash from cookie
      election_id: electionId,
      selections,
    });
    // We only need election_id and selections validated; code comes from cookie hash.
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid ballot submission.';
      // ignore code field error
      const nonCodeIssue = parsed.error.issues.find((i) => i.path.join('.') !== 'code');
      return { error: nonCodeIssue?.message || msg };
    }

    const admin = createAdminClient();
    const receipt = generateReceiptNumber();

    const { data, error } = await admin.rpc('submit_ballot', {
      p_election_id: electionId,
      p_code_hash: cookie.codeHash,
      p_selections: parsed.data.selections,
      p_receipt: receipt,
    });

    if (error) {
      // Surface friendly DB errors
      const m = error.message || 'Failed to submit ballot.';
      return { error: m };
    }

    const receiptNumber = typeof data === 'string' ? data : receipt;

    // Clear voting cookie
    const store = await cookies();
    store.set('bemsa_vote', '', { path: '/', maxAge: 0 });

    redirect(`/vote/success?receipt=${encodeURIComponent(receiptNumber)}`);
  } catch (err) {
    if (err && typeof err === 'object' && 'digest' in err && String((err as { digest?: string }).digest).startsWith('NEXT_REDIRECT')) {
      throw err;
    }
    return { error: safeErrorMessage(err, 'Failed to submit your ballot. Please try again.') };
  }
}
