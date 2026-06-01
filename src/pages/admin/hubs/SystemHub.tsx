import HubShell from "./HubShell";
import { Download, Trash2, Clock, Wrench, Zap, Sparkles, Crown, Rocket, Flame, HeartPulse } from "lucide-react";
import AdminBackup from "../AdminBackup";
import AdminExport from "../AdminExport";
import AdminCronJobs from "../AdminCronJobs";
import AdminRetention from "../AdminRetention";
import AdminToolbox from "../AdminToolbox";
import AdminPowerPack from "../AdminPowerPack";
import AdminProPack from "../AdminProPack";
import AdminEliteTools from "../AdminEliteTools";
import AdminLegendTools from "../AdminLegendTools";
import AdminTitanTools from "../AdminTitanTools";
import AdminCronHealth from "../AdminCronHealth";

const SystemHub = () => (
  <HubShell
    title="System"
    description="Backups, exports, scheduled jobs and data retention."
    tabs={[
      { key: "backup", label: "Backup / restore", icon: Download, render: () => <AdminBackup /> },
      { key: "export", label: "Data export", icon: Download, render: () => <AdminExport /> },
      { key: "cron", label: "Scheduled jobs", icon: Clock, render: () => <AdminCronJobs /> },
      { key: "cron-health", label: "Cron health", icon: HeartPulse, render: () => <AdminCronHealth /> },
      { key: "retention", label: "Data retention", icon: Trash2, render: () => <AdminRetention /> },
      { key: "toolbox", label: "Admin toolbox", icon: Wrench, render: () => <AdminToolbox /> },
      { key: "powerpack", label: "Power Pack", icon: Zap, render: () => <AdminPowerPack /> },
      { key: "propack", label: "Pro Pack", icon: Sparkles, render: () => <AdminProPack /> },
      { key: "elite", label: "Elite Tools", icon: Crown, render: () => <AdminEliteTools /> },
      { key: "legend", label: "Legend Tools", icon: Rocket, render: () => <AdminLegendTools /> },
      { key: "titan", label: "Titan Tools", icon: Flame, render: () => <AdminTitanTools /> },
    ]}
  />
);

export default SystemHub;
