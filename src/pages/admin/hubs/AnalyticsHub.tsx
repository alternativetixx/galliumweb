import HubShell from "./HubShell";
import { BarChart3, Users } from "lucide-react";
import AdminPageViews from "../AdminPageViews";
import AdminVisitors from "../AdminVisitors";
import AdminStats from "../AdminStats";

const AnalyticsHub = () => (
  <HubShell
    title="Analytics"
    description="Traffic, server stats and visitor insights."
    tabs={[
      { key: "views", label: "Page views", icon: BarChart3, render: () => <AdminPageViews /> },
      { key: "visitors", label: "Visitors", icon: Users, render: () => <AdminVisitors /> },
      { key: "stats", label: "Server stats", icon: BarChart3, render: () => <AdminStats /> },
    ]}
  />
);

export default AnalyticsHub;
