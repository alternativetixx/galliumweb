import HubShell from "./HubShell";
import { BarChart3, Users, MessageSquare, Brain, ThumbsUp } from "lucide-react";
import AdminPageViews from "../AdminPageViews";
import AdminVisitors from "../AdminVisitors";
import AdminStats from "../AdminStats";
import AdminAiConversations from "../AdminAiConversations";
import AdminAiKbAnalytics from "../AdminAiKbAnalytics";
import AdminCommandRatings from "../AdminCommandRatings";

const AnalyticsHub = () => (
  <HubShell
    title="Analytics"
    description="Traffic, server stats and visitor insights."
    tabs={[
      { key: "views", label: "Page views", icon: BarChart3, render: () => <AdminPageViews /> },
      { key: "visitors", label: "Visitors", icon: Users, render: () => <AdminVisitors /> },
      { key: "stats", label: "Server stats", icon: BarChart3, render: () => <AdminStats /> },
      { key: "ai-convs", label: "AI conversations", icon: MessageSquare, render: () => <AdminAiConversations /> },
      { key: "ai-kb", label: "AI KB analytics", icon: Brain, render: () => <AdminAiKbAnalytics /> },
      { key: "cmd-ratings", label: "Command ratings", icon: ThumbsUp, render: () => <AdminCommandRatings /> },
    ]}
  />
);

export default AnalyticsHub;
