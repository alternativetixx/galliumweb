import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Hash, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const PublicCaseLookup = () => {
  const [code, setCode] = useState("");
  const navigate = useNavigate();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (c) navigate(`/case/${encodeURIComponent(c)}`);
  };
  return (
    <form onSubmit={submit} className="glass rounded-xl p-4 flex items-center gap-2">
      <Hash size={14} className="text-primary shrink-0" />
      <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Look up a case code (e.g. INC-...-A4F2 or just A4F2)" className="bg-muted/50 border-0" />
      <Button type="submit" size="sm" variant="outline"><Search size={14} className="mr-1" /> Find</Button>
    </form>
  );
};

export default PublicCaseLookup;