import { createClient } from '@/lib/supabase/server';
import { requireAdminAction } from '@/lib/auth/guard';

export async function logAudit(action: string, entityType: string, entityId?: string | null, metadata?: Record<string, unknown>) {
  try {
    const admin = await requireAdminAction();
    const supabase = await createClient();
    await supabase.from('audit_logs').insert({
      actor_id: admin.id,
      action,
      entity_type: entityType,
      entity_id: entityId ?? null,
      metadata: metadata ?? null,
    });
  } catch {
    // Audit logging should not block primary action, but failures should be visible in server logs.
    console.error('[audit] failed to write audit log', { action, entityType, entityId });
  }
}
