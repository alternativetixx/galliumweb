import { useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const AdminPassword = () => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");

  const change = async () => {
    if (password !== confirm) { setMessage("Passwords don't match."); return; }
    if (password.length < 6) { setMessage("Password must be at least 6 characters."); return; }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { setMessage(error.message); } else { setMessage("Password updated successfully."); setPassword(""); setConfirm(""); }
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Change Password</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-sm">
        <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" className="bg-muted/50" />
        <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm password" className="bg-muted/50" />
        {message && <p className={`text-xs ${message.includes("success") ? "text-neon-green" : "text-destructive"}`}>{message}</p>}
        <Button onClick={change}>Update Password</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminPassword;
