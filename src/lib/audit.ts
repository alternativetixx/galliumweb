import { supabase } from "@/integrations/supabase/client";

const getIp = async (): Promise<string | null> => {
  try {
    const r = await fetch("https://api.ipify.org?format=json");
    const j = await r.json();
    return j.ip || null;
  } catch { return null; }
};

export const logAction = async (action: string, details?: Record<string, any>) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("admin_activity_log").insert({
      action,
      user_id: user.id,
      details: details || null,
      ip_address: null,
    });
  } catch (e) { /* swallow */ }
};

export const logLogin = async (email: string, success: boolean) => {
  try {
    const ip = await getIp();
    await supabase.from("login_history").insert({
      email,
      success,
      ip_address: ip,
      user_agent: navigator.userAgent.slice(0, 250),
    });
  } catch { /* swallow */ }
};
