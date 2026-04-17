import AdminLayout from "@/components/admin/AdminLayout";
import { useConfirmMode } from "@/hooks/useConfirmSetting";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ShieldCheck, ShieldAlert, ShieldOff } from "lucide-react";

const options = [
  { value: "all" as const, label: "Confirm every change", desc: "Maximum safety. Every save, edit, and delete asks for confirmation.", icon: ShieldCheck },
  { value: "destructive" as const, label: "Only destructive actions", desc: "Saves are instant. Deletes and resets still ask.", icon: ShieldAlert },
  { value: "never" as const, label: "Never ask", desc: "Fastest. No confirmation dialogs at all (use with care).", icon: ShieldOff },
];

const AdminConfirmSettings = () => {
  const [mode, setMode] = useConfirmMode();
  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2">Confirmation Preferences</h1>
      <p className="text-sm text-muted-foreground mb-6">Controls when admin actions ask for confirmation. Saved per browser.</p>
      <div className="grid gap-3">
        {options.map((o) => {
          const active = mode === o.value;
          return (
            <motion.button
              key={o.value}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setMode(o.value)}
              className={`text-left glass rounded-xl p-4 border transition-all ${active ? "border-primary/50 bg-primary/5" : "border-transparent hover:border-border/40"}`}
            >
              <div className="flex items-start gap-3">
                <o.icon className={active ? "text-primary" : "text-muted-foreground"} size={20} />
                <div>
                  <p className="text-sm font-bold text-foreground">{o.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{o.desc}</p>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </AdminLayout>
  );
};

export default AdminConfirmSettings;
