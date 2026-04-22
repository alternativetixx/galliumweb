import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

type PageSeoProps = {
  pageKey: string;
  title: string;
  description: string;
  path: string;
  ogImage?: string;
};

const DEFAULT_SITE_URL = "https://galliumdc.vercel.app";

const setMetaTag = (selector: string, attribute: "name" | "property", value: string, content: string) => {
  let tag = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, value);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

const setCanonical = (href: string) => {
  let tag = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!tag) {
    tag = document.createElement("link");
    tag.setAttribute("rel", "canonical");
    document.head.appendChild(tag);
  }
  tag.href = href;
};

const normalizePath = (path: string) => (path.startsWith("/") ? path : `/${path}`);

const PageSeo = ({ pageKey, title, description, path, ogImage }: PageSeoProps) => {
  useEffect(() => {
    let alive = true;

    const apply = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("key, value")
        .in("key", ["seo", "page_seo"]);

      if (!alive) return;

      const globalSeo = (data?.find((row) => row.key === "seo")?.value as Record<string, any> | undefined) || {};
      const pageSeo = (data?.find((row) => row.key === "page_seo")?.value as Record<string, any> | undefined) || {};
      const pageOverride = (pageSeo?.[pageKey] as Record<string, any> | undefined) || {};

      const finalTitle = pageOverride.title || title || globalSeo.title || "Gallium";
      const finalDescription = pageOverride.description || description || globalSeo.description || "Gallium Discord bot";
      const siteUrl = globalSeo.siteUrl || DEFAULT_SITE_URL;
      const finalPath = pageOverride.path || path;
      const finalUrl = `${siteUrl.replace(/\/$/, "")}${normalizePath(finalPath)}`;
      const image = ogImage || pageOverride.image || globalSeo.image || `${siteUrl.replace(/\/$/, "")}/favicon.ico`;

      document.title = finalTitle;
      setMetaTag('meta[name="description"]', "name", "description", finalDescription);
      setMetaTag('meta[property="og:title"]', "property", "og:title", finalTitle);
      setMetaTag('meta[property="og:description"]', "property", "og:description", finalDescription);
      setMetaTag('meta[property="og:url"]', "property", "og:url", finalUrl);
      setMetaTag('meta[property="og:image"]', "property", "og:image", image);
      setMetaTag('meta[name="twitter:title"]', "name", "twitter:title", finalTitle);
      setMetaTag('meta[name="twitter:description"]', "name", "twitter:description", finalDescription);
      setMetaTag('meta[name="twitter:image"]', "name", "twitter:image", image);
      setCanonical(finalUrl);
    };

    apply();

    return () => {
      alive = false;
    };
  }, [description, pageKey, path, title, ogImage]);

  return null;
};

export default PageSeo;
