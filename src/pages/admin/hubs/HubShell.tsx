import { ReactNode, useState } from "react";
import AdminLayout, { NestedAdminProvider } from "@/components/admin/AdminLayout";
import { useSearchParams } from "react-router-dom";

export interface HubTab {
  key: string;
  label: string;
  icon?: any;
  render: () => ReactNode;
}

interface Props {
  title: string;
  description?: string;
  tabs: HubTab[];
}

const HubShell = ({ title, description, tabs }: Props) => {
  const [params, setParams] = useSearchParams();
  const initial = params.get("tab") && tabs.find((t) => t.key === params.get("tab")) ? params.get("tab")! : tabs[0].key;
  const [active, setActive] = useState(initial);

  const setTab = (key: string) => {
    setActive(key);
    const next = new URLSearchParams(params);
    next.set("tab", key);
    setParams(next, { replace: true });
  };

  const ActiveTab = tabs.find((t) => t.key === active) || tabs[0];

  return (
    <AdminLayout>
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>

      <div className="sticky top-0 z-20 -mx-6 px-6 py-2 mb-6 bg-background/80 backdrop-blur border-b border-border/40 overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {tabs.map((t) => {
            const isActive = t.key === active;
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border ${
                  isActive
                    ? "bg-primary/10 text-primary border-primary/30"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40 border-transparent"
                }`}
              >
                {Icon && <Icon size={13} />}
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <NestedAdminProvider>
        <div key={active}>{ActiveTab.render()}</div>
      </NestedAdminProvider>
    </AdminLayout>
  );
};

export default HubShell;
