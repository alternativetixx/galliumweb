import { useState } from "react";
import { motion } from "framer-motion";
import { Bell } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const StatusSubscribeForm = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) { toast.error("Enter a valid email"); return; }
    setLoading(true);
    const { error } = await supabase.from("status_subscribers").insert({ email });
    setLoading(false);
    if (error) {
      if (error.code === "23505") toast.info("You're already subscribed");
      else toast.error("Could not subscribe");
      return;
    }
    setEmail(""); toast.success("Subscribed to status updates");
  };

  return (
    <motion.form
      onSubmit={submit}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-5 flex flex-col sm:flex-row gap-3 items-stretch"
    >
      <div className="flex items-center gap-2 text-sm text-foreground">
        <Bell size={16} className="text-primary" />
        <span className="font-semibold">Get status alerts</span>
      </div>
      <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@example.com" className="bg-muted/50 flex-1" />
      <Button type="submit" disabled={loading} size="sm">{loading ? "..." : "Subscribe"}</Button>
    </motion.form>
  );
};

export default StatusSubscribeForm;
