import { supabase } from "@/integrations/supabase/client";

export async function sendCaseWebhook(caseId: string) {
  try {
    const { data, error } = await supabase.functions.invoke("resend-webhook", { body: { case_id: caseId } });
    if (error) throw error;
    return data as { sent: number; total: number };
  } catch {
    return { sent: 0, total: 0 };
  }
}