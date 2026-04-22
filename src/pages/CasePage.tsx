import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Hash, AlertCircle, CheckCircle2, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import PageSeo from "@/components/PageSeo";
import CaseTimeline from "@/components/CaseTimeline";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const labelFor: Record<string, string> = {
  bot_offline: "Bot offline",
  bot_online: "Bot recovered",
  watchdog_offline: "Watchdog detected offline",
  manual_incident: "Manual incident",
  daily_report: "Daily report",
  changelog: "Changelog",
  feature_release: "Feature release",
  maintenance: "Maintenance",
  error: "Error",
};

const CasePage = () => {
  const { code } = useParams();
  const [caseRow, setCaseRow] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!code) return;
    supabase.from("event_cases").select("*").ilike("case_code", `%${code}%`).maybeSingle().then(({ data }) => {
      setCaseRow(data);
      setLoading(false);
    });
  }, [code]);

  if (loading) return <div className="container mx-auto px-4 pt-32 pb-20"><div className="glass rounded-xl p-8 text-center text-muted-foreground">Loading case…</div></div>;
  if (!caseRow) return (
    <div className="container mx-auto px-4 pt-32 pb-20">
      <PageSeo pageKey="case-not-found" title="Case not found | Gallium" description="The requested case could not be found." path={`/case/${code}`} />
      <div className="glass rounded-xl p-8 text-center">
        <AlertCircle className="mx-auto mb-3 text-destructive" size={32} />
        <p className="text-foreground font-medium">Case not found</p>
        <p className="text-sm text-muted-foreground mt-1">No case matches the code "{code}".</p>
        <Link to="/status" className="inline-flex items-center gap-1 text-primary text-sm mt-4 hover:underline"><ArrowLeft size={14} /> Back to status</Link>
      </div>
    </div>
  );

  const isResolved = caseRow.status === "resolved" || caseRow.status === "closed";
  const projectRef = (import.meta.env.VITE_SUPABASE_PROJECT_ID as string) || "";
  const ogUrl = `https://${projectRef}.supabase.co/functions/v1/og-case?code=${encodeURIComponent(caseRow.case_code)}`;
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <div className="container mx-auto px-4 pt-32 pb-20 max-w-3xl">
      <PageSeo pageKey={`case-${caseRow.case_code}`} title={`${caseRow.case_code} · ${caseRow.title} | Gallium`} description={caseRow.summary || caseRow.title} path={`/case/${caseRow.case_code}`} ogImage={ogUrl} />
      <Link to="/status" className="inline-flex items-center gap-1 text-muted-foreground text-sm mb-4 hover:text-primary"><ArrowLeft size={14} /> Back to status</Link>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-8">
        <div className="flex items-center gap-2 mb-3">
          <Hash size={14} className="text-primary" />
          <span className="font-mono text-sm text-primary">{caseRow.case_code}</span>
          <Badge variant="outline" className="text-[10px]">{labelFor[caseRow.source_type] || caseRow.source_type}</Badge>
          <Badge variant={isResolved ? "default" : "destructive"} className="text-[10px]">
            {isResolved ? <><CheckCircle2 size={10} className="mr-1" /> Resolved</> : <><AlertCircle size={10} className="mr-1" /> {caseRow.status}</>}
          </Badge>
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-3">{caseRow.title}</h1>
        {caseRow.summary && <p className="text-muted-foreground mb-6">{caseRow.summary}</p>}

        {caseRow.public_details && (
          <div className="border-l-2 border-primary/40 pl-4 py-1 mb-6">
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Details</p>
            <p className="text-sm text-foreground whitespace-pre-wrap">{caseRow.public_details}</p>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-6 pt-4 border-t border-border/30">
          <Calendar size={12} />
          Opened {new Date(caseRow.created_at).toLocaleString()}
          {caseRow.updated_at !== caseRow.created_at && <> · Updated {new Date(caseRow.updated_at).toLocaleString()}</>}
        </div>

        <CaseTimeline caseId={caseRow.id} sourceType={caseRow.source_type} />

        <div className="flex gap-2 mt-6 pt-4 border-t border-border/30">
          <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success("Link copied"); }}>Copy link</Button>
          <Button size="sm" variant="outline" asChild><a href={ogUrl} target="_blank" rel="noopener noreferrer">Preview share image</a></Button>
        </div>
      </motion.div>
    </div>
  );
};

export default CasePage;