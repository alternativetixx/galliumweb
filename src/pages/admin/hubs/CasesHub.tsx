import HubShell from "./HubShell";
import { Search, Download, AlertTriangle, CalendarClock, Wrench } from "lucide-react";
import AdminCaseSearch from "../AdminCaseSearch";
import AdminAuditExport from "../AdminAuditExport";
import AdminIncidentsErrors from "../AdminIncidentsErrors";
import AdminMaintenanceWindows from "../AdminMaintenanceWindows";
import AdminMaintenance from "../AdminMaintenance";

const CasesHub = () => (
  <HubShell
    title="Cases & Incidents"
    description="Search every case, manage incidents and maintenance windows."
    tabs={[
      { key: "search", label: "Case search", icon: Search, render: () => <AdminCaseSearch /> },
      { key: "incidents", label: "Incidents & errors", icon: AlertTriangle, render: () => <AdminIncidentsErrors /> },
      { key: "maintenance", label: "Maintenance plan", icon: CalendarClock, render: () => <AdminMaintenanceWindows /> },
      { key: "maintenance-mode", label: "Maintenance mode", icon: Wrench, render: () => <AdminMaintenance /> },
      { key: "audit", label: "Audit export", icon: Download, render: () => <AdminAuditExport /> },
    ]}
  />
);

export default CasesHub;
