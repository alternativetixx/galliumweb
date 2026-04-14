import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const defaultFaqs: FaqItem[] = [
  { id: "1", question: "How do I add GalliumBOT to my server?", answer: "Click the 'Add to Discord' button on our homepage and authorize the bot for your server." },
  { id: "2", question: "Is GalliumBOT free?", answer: "Yes! GalliumBOT is completely free to use with all features included." },
  { id: "3", question: "How do I set up moderation?", answer: "Use /setup to configure auto-mod settings and moderation channels." },
  { id: "4", question: "Can I customize the prefix?", answer: "GalliumBOT uses slash commands (/) by default. No prefix configuration needed." },
  { id: "5", question: "Where can I get support?", answer: "Join our Discord support server or visit the Support page." },
];

const Docs = () => {
  const [faqs, setFaqs] = useState<FaqItem[]>(defaultFaqs);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("faq_entries")
      .select("*")
      .order("sort_order")
      .then(({ data }) => {
        if (data && data.length > 0) setFaqs(data);
      });
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="container mx-auto px-4 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-primary text-glow">Documentation</span>
          </h1>
          <p className="text-muted-foreground">Everything you need to get started with GalliumBOT.</p>
        </motion.div>

        {/* Getting Started */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-xl p-6 mb-8">
          <h2 className="text-xl font-bold text-foreground mb-4">Getting Started</h2>
          <ol className="space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">1</span>Invite GalliumBOT to your server using the invite link.</li>
            <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">2</span>Grant the required permissions when prompted.</li>
            <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">3</span>Use <code className="text-primary font-mono">/help</code> to see all available commands.</li>
            <li className="flex gap-3"><span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">4</span>Run <code className="text-primary font-mono">/setup</code> to configure the bot for your server.</li>
          </ol>
        </motion.div>

        {/* FAQ */}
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
                className="w-full flex items-center justify-between p-4 text-left"
              >
                <span className="text-sm font-medium text-foreground">{faq.question}</span>
                <ChevronDown
                  className={`w-4 h-4 text-muted-foreground transition-transform ${
                    openId === faq.id ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openId === faq.id && (
                <div className="px-4 pb-4">
                  <p className="text-sm text-muted-foreground">{faq.answer}</p>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Docs;
