import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export const usePageView = () => {
  const location = useLocation();

  useEffect(() => {
    supabase.rpc("increment_page_view", { p_path: location.pathname }).then();
  }, [location.pathname]);
};
