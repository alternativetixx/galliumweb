import { ReactNode } from "react";
import AdminSidebar from "./AdminSidebar";
import AdminCommandPalette from "./AdminCommandPalette";
import { useAdminAuth } from "@/hooks/useAdminAuth";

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
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;
