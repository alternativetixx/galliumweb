import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";

const BotStatusBadge = ({ size = "md" }: { size?: "sm" | "md" | "lg" }) => {
  const [status, setStatus] = useState<"online" | "offline" | "maintenance">("offline");
  const [lastPing, setLastPing] = useState<string | null>(null);

  const checkStatus = () => {
    supabase
      .from("bot_instances")
      .select("*")
      .eq("bot_id", "main")
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        const pingTime = new Date(data.last_ping || 0).getTime();
        const now = Date.now();
        const diffMin = (now - pingTime) / 60000;

        // Check manual override
        supabase
          .from("site_settings")
          .select("value")
          .eq("key", "bot_status")
          .maybeSingle()
          .then(({ data: settingsData }) => {
            const manualStatus = settingsData?.value && typeof settingsData.value === "object" && "status" in settingsData.value
              ? (settingsData.value as any).status
              : null;

            if (manualStatus === "maintenance") {
              setStatus("maintenance");
            } else if (diffMin > 10) {
              setStatus("offline");
            } else {
              setStatus("online");
            }
            setLastPing(data.last_ping);
          });
      });
  };

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 10000); // check every 10s

    const channel = supabase
      .channel(`bot-status-badge-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "bot_instances" }, () => checkStatus())
      .on("postgres_changes", { event: "*", schema: "public", table: "site_settings" }, () => checkStatus())
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, []);

  const colors = {
    online: "bg-[hsl(var(--neon-green))]",
    offline: "bg-destructive",
    maintenance: "bg-[hsl(var(--neon-orange))]",
  };

  const labels = { online: "Online", offline: "Offline", maintenance: "Maintenance" };

  const sizeClasses = {
    sm: "w-2 h-2",
    md: "w-3 h-3",
    lg: "w-4 h-4",
  };

  return (
    <motion.div
      className="flex items-center gap-2"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <motion.div
        className={`${sizeClasses[size]} rounded-full ${colors[status]}`}
        animate={{
          boxShadow: status === "online"
            ? ["0 0 0px hsl(var(--neon-green) / 0.5)", "0 0 15px hsl(var(--neon-green) / 0.8)", "0 0 0px hsl(var(--neon-green) / 0.5)"]
            : status === "maintenance"
              ? ["0 0 0px hsl(var(--neon-orange) / 0.5)", "0 0 15px hsl(var(--neon-orange) / 0.8)", "0 0 0px hsl(var(--neon-orange) / 0.5)"]
              : "none",
          scale: status === "online" ? [1, 1.2, 1] : 1,
        }}
        transition={{ duration: 2, repeat: Infinity }}
      />
      {size !== "sm" && (
        <span className={`text-xs font-medium ${status === "online" ? "text-[hsl(var(--neon-green))]" : status === "maintenance" ? "text-[hsl(var(--neon-orange))]" : "text-destructive"}`}>
          {labels[status]}
        </span>
      )}
    </motion.div>
  );
};

export default BotStatusBadge;
