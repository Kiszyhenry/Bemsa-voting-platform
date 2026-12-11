'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireAdminAction } from '@/lib/auth/guard';
import { safeErrorMessage } from '@/lib/utils';
import { generateInvitationCode, hashInvitationCode, codePrefix, codeLast4 } from '@/lib/voting/codes';
import { createAdminClient } from '@/lib/supabase/admin';

export type ActionState = { error?: string; success?: string; codes?: string[] };

function s(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === 'string' ? v.trim() : '';
}
function b(formData: FormData, key: string) {
  return formData.get(key) === 'on' || formData.get(key) === 'true';
}

async function audit(action: string, entityType: string, entityId?: string | null, metadata?: Record<string, unknown>) {
  const admin = await requireAdminAction();
  const supabase = await createClient();
  await supabase.from('audit_logs').insert({
    actor_id: admin.id,
    action,
    entity_type: entityType,
    entity_id: entityId ?? null,
    metadata: metadata ?? {},
  });
}

export async function createElectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const admin = await requireAdminAction();
    const title = s(formData, 'title');
    const description = s(formData, 'description');
    const starts_at = s(formData, 'starts_at');
    const ends_at = s(formData, 'ends_at');
    const results_visibility = s(formData, 'results_visibility') || 'live';

    if (!title || title.length < 3) return { error: 'Election title is required (min 3 characters).' };
    if (!starts_at || !ends_at) return { error: 'Start and end date/time are required.' };
    if (new Date(ends_at) <= new Date(starts_at)) return { error: 'End time must be after start time.' };
    if (!['hidden', 'live', 'published'].includes(results_visibility)) return { error: 'Invalid results visibility.' };

    const supabase = await createClient();
    const { data, error } = await supabase
      .from('elections')
      .insert({ title, description: description || null, starts_at: new Date(starts_at).toISOString(), ends_at: new Date(ends_at).toISOString(), results_visibility, status: 'upcoming', created_by: admin.id })
      .select('id')
      .single();
    if (error) return { error: error.message };

    await audit('election_created', 'election', data.id, { title });
    redirect(`/admin/elections/${data.id}`);
  } catch (e) {
    if (e && typeof e === 'object' && 'digest' in e && String((e as any).digest).startsWith('NEXT_REDIRECT')) throw e;
    return { error: safeErrorMessage(e) };
  }
}

export async function updateElectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await requireAdminAction();
    const id = s(formData, 'id');
    const title = s(formData, 'title');
    const description = s(formData, 'description');
    const starts_at = s(formData, 'starts_at');
    const ends_at = s(formData, 'ends_at');
    const results_visibility = s(formData, 'results_visibility') || 'live';
    const status = s(formData, 'status') || 'upcoming';

    if (!id) return { error: 'Missing election id.' };
    if (!title || title.length < 3) return { error: 'Election title is required.' };
    if (!starts_at || !ends_at) return { error: 'Start and end date/time are required.' };
    if (new Date(ends_at) <= new Date(starts_at)) return { error: 'End time must be after start time.' };

    const supabase = await createClient();
    const { error } = await supabase
      .from('elections')
      .update({ title, description: description || null, starts_at: new Date(starts_at).toISOString(), ends_at: new Date(ends_at).toISOString(), results_visibility, status })
      .eq('id', id);
    if (error) return { error: error.message };

    await audit('election_updated', 'election', id, { title, status, results_visibility });
    revalidatePath(`/admin/elections/${id}`);
    revalidatePath('/admin/elections');
    revalidatePath('/admin/dashboard');
    return { success: 'Election updated successfully.' };
  } catch (e) {
    return { error: safeErrorMessage(e) };
  }
}

export async function setElectionStatusAction(formData: FormData) {
  await requireAdminAction();
  const id = s(formData, 'id');
  const status = s(formData, 'status');
  if (!id || !['upcoming', 'active', 'suspended', 'completed'].includes(status)) return;
  const supabase = await createClient();
  await supabase.from('elections').update({ status }).eq('id', id);
  await audit('election_status_changed', 'election', id, { status });
  revalidatePath(`/admin/elections/${id}`);
  revalidatePath('/admin/elections');
  revalidatePath('/admin/dashboard');
  revalidatePath('/results');
}

export async function deleteElectionAction(formData: FormData) {
  await requireAdminAction();
  const id = s(formData, 'id');
  if (!id) return;
  const supabase = await createClient();
  // Prevent deleting elections that already have ballots
  const { count } = await supabase.from('ballots').select('*', { count: 'exact', head: true }).eq('election_id', id);
  if ((count || 0) > 0) {
    redirect(`/admin/elections/${id}?error=${encodeURIComponent('Cannot delete an election that already has submitted ballots.')}`);
  }
  await supabase.from('elections').delete().eq('id', id);
  await audit('election_deleted', 'election', id, {});
  revalidatePath('/admin/elections');
  revalidatePath('/admin/dashboard');
  redirect('/admin/elections');
}

export async function createPositionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await requireAdminAction();
    const election_id = s(formData, 'election_id');
    const title = s(formData, 'title');
    const sort_order = Number(s(formData, 'sort_order') || 0);
    const allow_abstention = b(formData, 'allow_abstention');
    if (!election_id || !title) return { error: 'Position title is required.' };
    const supabase = await createClient();
    const { data, error } = await supabase.from('positions').insert({ election_id, title, sort_order, allow_abstention }).select('id').single();
    if (error) return { error: error.message };
    await audit('position_created', 'position', data.id, { election_id, title });
    revalidatePath(`/admin/elections/${election_id}`);
    return { success: 'Position added.' };
  } catch (e) {
    return { error: safeErrorMessage(e) };
  }
}

export async function deletePositionAction(formData: FormData) {
  await requireAdminAction();
  const id = s(formData, 'id');
  const election_id = s(formData, 'election_id');
  const supabase = await createClient();
  const { count } = await supabase.from('ballot_selections').select('*', { count: 'exact', head: true }).eq('position_id', id);
  if ((count || 0) > 0) return;
  await supabase.from('positions').delete().eq('id', id);
  await audit('position_deleted', 'position', id, { election_id });
  revalidatePath(`/admin/elections/${election_id}`);
}

export async function createCandidateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await requireAdminAction();
    const election_id = s(formData, 'election_id');
    const position_id = s(formData, 'position_id');
    const full_name = s(formData, 'full_name');
    const department = s(formData, 'department');
    const level = s(formData, 'level');
    const details = s(formData, 'details');
    let photo_url = s(formData, 'photo_url');

    if (!election_id || !position_id || !full_name) return { error: 'Name, election, and position are required.' };

    const file = formData.get('photo') as File | null;
    if (file && file.size > 0) {
      if (file.size > 5 * 1024 * 1024) return { error: 'Photo must be 5MB or less.' };
      if (!file.type.startsWith('image/')) return { error: 'Photo must be an image file.' };
      const supabase = await createClient();
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `${election_id}/${crypto.randomUUID()}.${ext || 'jpg'}`;
      const bytes = Buffer.from(await file.arrayBuffer());
      const { error: upErr } = await supabase.storage.from('candidate-photos').upload(path, bytes, { contentType: file.type, upsert: false });
      if (upErr) return { error: `Photo upload failed: ${upErr.message}` };
      const { data: pub } = supabase.storage.from('candidate-photos').getPublicUrl(path);
      photo_url = pub.publicUrl;
    }

    const supabase = await createClient();
    const { data, error } = await supabase.from('candidates').insert({
      election_id,
      position_id,
      full_name,
      department: department || null,
      level: level || null,
      details: details || null,
      photo_url: photo_url || null,
      is_active: true,
    }).select('id').single();
    if (error) return { error: error.message };
    await audit('candidate_created', 'candidate', data.id, { election_id, position_id, full_name });
    revalidatePath('/admin/candidates');
    revalidatePath(`/admin/elections/${election_id}`);
    return { success: 'Candidate added successfully.' };
  } catch (e) {
    return { error: safeErrorMessage(e) };
  }
}

export async function updateCandidateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await requireAdminAction();
    const id = s(formData, 'id');
    const election_id = s(formData, 'election_id');
    const position_id = s(formData, 'position_id');
    const full_name = s(formData, 'full_name');
    const department = s(formData, 'department');
    const level = s(formData, 'level');
    const details = s(formData, 'details');
    let photo_url = s(formData, 'existing_photo_url');
    const existingIsActive = s(formData, 'existing_is_active');
    const is_active = existingIsActive === 'false' ? false : true;

    if (!id || !election_id || !position_id || !full_name) return { error: 'Missing required candidate fields.' };

    const file = formData.get('photo') as File | null;
    if (file && file.size > 0) {
      if (file.size > 5 * 1024 * 1024) return { error: 'Photo must be 5MB or less.' };
      if (!file.type.startsWith('image/')) return { error: 'Photo must be an image file.' };
      const supabase = await createClient();
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `${election_id}/${crypto.randomUUID()}.${ext || 'jpg'}`;
      const bytes = Buffer.from(await file.arrayBuffer());
      const { error: upErr } = await supabase.storage.from('candidate-photos').upload(path, bytes, { contentType: file.type, upsert: false });
      if (upErr) return { error: `Photo upload failed: ${upErr.message}` };
      const { data: pub } = supabase.storage.from('candidate-photos').getPublicUrl(path);
      photo_url = pub.publicUrl;
    }

    const supabase = await createClient();
    const { error } = await supabase.from('candidates').update({
      position_id, full_name, department: department || null, level: level || null, details: details || null, photo_url: photo_url || null, is_active,
    }).eq('id', id);
    if (error) return { error: error.message };
    await audit('candidate_updated', 'candidate', id, { election_id, full_name });
    revalidatePath('/admin/candidates');
    revalidatePath(`/admin/elections/${election_id}`);
    return { success: 'Candidate updated successfully.' };
  } catch (e) {
    return { error: safeErrorMessage(e) };
  }
}

export async function deleteCandidateAction(formData: FormData) {
  await requireAdminAction();
  const id = s(formData, 'id');
  const election_id = s(formData, 'election_id');
  if (!id) return;
  const supabase = await createClient();
  // block deletion if ballots exist for election
  const { count: ballotCount } = await supabase.from('ballots').select('*', { count: 'exact', head: true }).eq('election_id', election_id);
  if ((ballotCount || 0) > 0) {
    // soft-disable instead
    await supabase.from('candidates').update({ is_active: false }).eq('id', id);
    await audit('candidate_deactivated', 'candidate', id, { election_id, reason: 'ballots_exist' });
    revalidatePath('/admin/candidates');
    return;
  }
  const { count: selCount } = await supabase.from('ballot_selections').select('*', { count: 'exact', head: true }).eq('candidate_id', id);
  if ((selCount || 0) > 0) {
    await supabase.from('candidates').update({ is_active: false }).eq('id', id);
    await audit('candidate_deactivated', 'candidate', id, { election_id, reason: 'has_selections' });
    revalidatePath('/admin/candidates');
    return;
  }
  await supabase.from('candidates').delete().eq('id', id);
  await audit('candidate_deleted', 'candidate', id, { election_id });
  revalidatePath('/admin/candidates');
  revalidatePath(`/admin/elections/${election_id}`);
}

export async function generateCodesAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await requireAdminAction();
    const election_id = s(formData, 'election_id');
    const count = Math.max(1, Math.min(500, Number(s(formData, 'count') || 1)));
    if (!election_id) return { error: 'Select an election.' };

    const admin = createAdminClient();
    const batchId = crypto.randomUUID();
    const plainCodes: string[] = [];
    const rows: any[] = [];

    for (let i = 0; i < count; i++) {
      // generate unique code (retry a few times for uniqueness)
      let code = '';
      let hash = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        code = generateInvitationCode();
        hash = hashInvitationCode(code);
        if (!rows.some((r) => r.code_hash === hash)) break;
      }
      plainCodes.push(code);
      rows.push({
        election_id,
        code_hash: hash,
        code_prefix: codePrefix(code),
        code_last4: codeLast4(code),
        status: 'unused',
        batch_id: batchId,
      });
    }

    const { error } = await admin.from('invitation_codes').insert(rows);
    if (error) return { error: error.message };

    await audit('codes_generated', 'invitation_code_batch', batchId, { election_id, count });
    revalidatePath('/admin/codes');
    revalidatePath('/admin/dashboard');
    return { success: `${count} invitation code(s) generated. Copy or download them now — plaintext codes are not stored and cannot be recovered later.`, codes: plainCodes };
  } catch (e) {
    return { error: safeErrorMessage(e) };
  }
}

export async function revokeCodeAction(formData: FormData) {
  await requireAdminAction();
  const id = s(formData, 'id');
  const election_id = s(formData, 'election_id');
  if (!id) return;
  const supabase = await createClient();
  const { data } = await supabase.from('invitation_codes').select('status').eq('id', id).maybeSingle();
  if (!data || data.status !== 'unused') return;
  await supabase.from('invitation_codes').update({ status: 'revoked', revoked_at: new Date().toISOString() }).eq('id', id).eq('status', 'unused');
  await audit('code_revoked', 'invitation_code', id, { election_id });
  revalidatePath('/admin/codes');
  revalidatePath('/admin/dashboard');
}
