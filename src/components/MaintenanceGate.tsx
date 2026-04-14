import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Wrench } from "lucide-react";

const MaintenanceGate = ({ children }: { children: React.ReactNode }) => {
  const [maintenance, setMaintenance] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "maintenance_mode").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "enabled" in data.value) {
        setMaintenance((data.value as any).enabled);
      }
      setChecked(true);
    });
  }, []);

  if (!checked) return null;

  if (maintenance && !window.location.pathname.startsWith("/admin")) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Wrench className="w-16 h-16 text-primary mx-auto mb-4 animate-pulse-glow" />
          <h1 className="text-3xl font-bold text-foreground mb-2">Under Maintenance</h1>
          <p className="text-muted-foreground">We'll be back shortly. Thank you for your patience.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default MaintenanceGate;
