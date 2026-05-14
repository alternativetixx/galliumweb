import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import PageSeo from "@/components/PageSeo";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const defaultFaqs: FaqItem[] = [
  { id: "1", question: "How do I add Gallium to my server?", answer: "Click the 'Add to Discord' button on our homepage and authorize the bot for your server." },
  { id: "2", question: "Is Gallium free?", answer: "Yes! Gallium is completely free to use with all features included." },
  { id: "3", question: "How do I set up moderation?", answer: "Use ;help to see all available commands. Configure automod with ;automod enable <feature>." },
  { id: "4", question: "Can I customize the prefix?", answer: "Yes! Use ;prefix set <new_prefix> to change the server prefix." },
  { id: "5", question: "Where can I get support?", answer: "Join our Discord support server or visit the Support page." },
];

const Docs = () => {
  const [faqs, setFaqs] = useState<FaqItem[]>(defaultFaqs);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    supabase.from("faq_entries").select("*").order("sort_order").then(({ data }) => {
      if (data && data.length > 0) setFaqs(data);
    });

    const channel = supabase
      .channel("faq-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "faq_entries" }, () => {
        supabase.from("faq_entries").select("*").order("sort_order").then(({ data }) => {
          if (data && data.length > 0) setFaqs(data);
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <PageSeo
        pageKey="docs"
        title="Gallium Documentation — Setup, Guides & Frequently Asked Questions"
        description="Get started with the Gallium Discord bot: invite the bot, configure permissions, set a custom prefix, enable AutoMod, manage moderation, economy and music modules, and find answers to the most common questions in our complete documentation hub."
        path="/docs"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map(f => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }}
      />
      <div className="container mx-auto px-4 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-primary text-glow">Documentation</span>
          </h1>
          <p className="text-muted-foreground">Everything you need to get started with Gallium.</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-6 mb-8">
          <h2 className="text-xl font-bold text-foreground mb-4">Getting Started</h2>
          <ol className="space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">1</span>Invite Gallium to your server using the invite link.</li>
            <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">2</span>Grant the required permissions when prompted.</li>
            <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">3</span>Use <code className="text-primary font-mono">;help</code> to see all available commands.</li>
            <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">4</span>Configure the bot with <code className="text-primary font-mono">;prefix set</code> and <code className="text-primary font-mono">;automod enable</code>.</li>
          </ol>
        </motion.div>

        <h2 className="text-xl font-bold text-foreground mb-4">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <motion.div
              key={faq.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl overflow-hidden"
            >
              <button
                onClick={() => setOpenId(openId === faq.id ? null : faq.id)}
                className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/20 transition-colors"
              >
                <span className="text-sm font-medium text-foreground">{faq.question}</span>
                <motion.div animate={{ rotate: openId === faq.id ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </motion.div>
              </button>
              <AnimatePresence>
                {openId === faq.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="px-4 pb-4">
                      <p className="text-sm text-muted-foreground">{faq.answer}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Docs;
