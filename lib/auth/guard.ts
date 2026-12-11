import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/types/db';

export async function getSessionUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

export async function getAdminProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, full_name, created_at')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile) return null;
  if (profile.role !== 'admin' && profile.role !== 'super_admin') return null;
  return profile as Profile;
}

export async function requireAdmin(): Promise<Profile> {
  const profile = await getAdminProfile();
  if (!profile) redirect('/admin/login');
  return profile;
}

export async function requireAdminAction(): Promise<Profile> {
  const profile = await getAdminProfile();
  if (!profile) throw new Error('Unauthorized. Admin access required.');
  return profile;
}
