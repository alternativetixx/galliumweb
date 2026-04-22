import { ReactNode } from "react";
import AdminSidebar from "./AdminSidebar";
import AdminCommandPalette from "./AdminCommandPalette";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { Search } from "lucide-react";

const AdminLayout = ({ children }: { children: ReactNode }) => {
  const { loading } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <AdminSidebar />
      <AdminCommandPalette />
      <main className="flex-1 ml-60 p-6 overflow-auto">
        <div className="hidden md:flex justify-end mb-2">
          <kbd className="inline-flex items-center gap-1 text-[10px] text-muted-foreground bg-muted/40 border border-border/40 rounded px-2 py-1">
            <Search size={10} /> Press <span className="font-mono">⌘ K</span> to search · case codes work too
          </kbd>
        </div>
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;
