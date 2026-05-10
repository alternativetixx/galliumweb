import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import { logAction } from "@/lib/audit";

const ADMIN_EMAIL = "krishabbastakoti@gmail.com";

export const useAdminAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session || session.user.email !== ADMIN_EMAIL) {
        setUser(null);
        navigate("/admin");
      } else {
        setUser(session.user);
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!data.session || data.session.user.email !== ADMIN_EMAIL) {
        navigate("/admin");
      } else {
        setUser(data.session.user);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const logout = async () => {
    await logAction("admin.logout");
    await supabase.auth.signOut();
    navigate("/admin");
  };

  return { user, loading, logout };
};
