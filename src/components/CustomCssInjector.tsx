import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const CustomCssInjector = () => {
  const [css, setCss] = useState("");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "custom_css").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "css" in data.value) setCss((data.value as any).css);
    });
  }, []);

  if (!css) return null;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
};

export default CustomCssInjector;
