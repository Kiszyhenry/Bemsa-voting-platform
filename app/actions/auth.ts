'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type ActionState = { error?: string; success?: string };

function getString(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = getString(formData, 'email').toLowerCase();
  const password = String(formData.get('password') || '');
  const next = getString(formData, 'next') || '/admin/dashboard';

  if (!email || !password) return { error: 'Email and password are required.' };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { error: 'Invalid email or password.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', data.user.id)
    .maybeSingle();

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    await supabase.auth.signOut();
    return { error: 'This account is not authorized as an administrator. Contact the system administrator.' };
  }

  try {
    await supabase.from('audit_logs').insert({
      actor_id: data.user.id,
      action: 'admin_login',
      entity_type: 'auth',
      entity_id: data.user.id,
      metadata: { email },
    });
  } catch {
    // Best-effort audit log
  }

  redirect(next.startsWith('/admin') ? next : '/admin/dashboard');
}

export async function logoutAction() {
  const supabase = await createClient();
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('audit_logs').insert({
        actor_id: user.id,
        action: 'admin_logout',
        entity_type: 'auth',
        entity_id: user.id,
        metadata: {},
      });
    }
  } catch {
    // ignore
  }
  await supabase.auth.signOut();
  redirect('/admin/login');
}
