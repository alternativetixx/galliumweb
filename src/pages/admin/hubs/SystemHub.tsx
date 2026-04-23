import HubShell from "./HubShell";
import { Download, Trash2, Clock } from "lucide-react";
import AdminBackup from "../AdminBackup";
import AdminExport from "../AdminExport";
import AdminCronJobs from "../AdminCronJobs";
import AdminRetention from "../AdminRetention";

const SystemHub = () => (
  <HubShell
    title="System"
    description="Backups, exports, scheduled jobs and data retention."
    tabs={[
      { key: "backup", label: "Backup / restore", icon: Download, render: () => <AdminBackup /> },
      { key: "export", label: "Data export", icon: Download, render: () => <AdminExport /> },
      { key: "cron", label: "Scheduled jobs", icon: Clock, render: () => <AdminCronJobs /> },
      { key: "retention", label: "Data retention", icon: Trash2, render: () => <AdminRetention /> },
    ]}
  />
);

export default SystemHub;
