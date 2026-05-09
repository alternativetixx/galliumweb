import { supabase } from "@/integrations/supabase/client";

/**
 * Insert a row into admin_activity_log. Silently no-ops if no auth session
 * (RLS requires auth.uid()). Best-effort: never throws to the caller.
 */
export const logAdminAction = async (
  action: string,
  details?: Record<string, any>,
) => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) return;
    await supabase.from("admin_activity_log").insert({
      user_id: session.user.id,
      action,
      details: { ...(details || {}), email: session.user.email, ua: navigator.userAgent },
    } as any);
  } catch {
    /* swallow */
  }
};

/** Fire-and-forget variant for hot paths (no await). */
export const logAdminActionFireAndForget = (action: string, details?: Record<string, any>) => {
  void logAdminAction(action, details);
};