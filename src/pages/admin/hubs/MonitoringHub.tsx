import HubShell from "./HubShell";
import { Activity, AlertTriangle, FileText, Bot, BadgeCheck, BarChart3, Sliders } from "lucide-react";
import AdminUptime from "../AdminUptime";
import AdminUptimeHistory from "../AdminUptimeHistory";
import AdminBotStatus from "../AdminBotStatus";
import AdminIncidents from "../AdminIncidents";
import AdminErrorLog from "../AdminErrorLog";
import AdminStatusBadge from "../AdminStatusBadge";
import AdminUptimeControls from "../AdminUptimeControls";

const MonitoringHub = () => (
  <HubShell
    title="Monitoring"
    description="Uptime, bot status, incidents, errors and status badge."
    tabs={[
      { key: "uptime", label: "Uptime", icon: Activity, render: () => <AdminUptime /> },
      { key: "controls", label: "Uptime controls", icon: Sliders, render: () => <AdminUptimeControls /> },
      { key: "history", label: "Uptime history", icon: BarChart3, render: () => <AdminUptimeHistory /> },
      { key: "bot", label: "Bot status", icon: Bot, render: () => <AdminBotStatus /> },
      { key: "incidents", label: "Incidents", icon: AlertTriangle, render: () => <AdminIncidents /> },
      { key: "errors", label: "Error log", icon: FileText, render: () => <AdminErrorLog /> },
      { key: "badge", label: "Status badge", icon: BadgeCheck, render: () => <AdminStatusBadge /> },
    ]}
  />
);

export default MonitoringHub;
