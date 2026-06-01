import HubShell from "./HubShell";
import { Webhook, BellRing, Bell, Mail, CalendarRange, Send, History as HistoryIcon, Moon, ShieldAlert, BarChart3, Layers } from "lucide-react";
import AdminDiscordWebhook from "../AdminDiscordWebhook";
import AdminWebhookNotifications from "../AdminWebhookNotifications";
import AdminWebhookTester from "../AdminWebhookTester";
import AdminNotifications from "../AdminNotifications";
import AdminDailyReport from "../AdminDailyReport";
import AdminWeeklyDigest from "../AdminWeeklyDigest";
import AdminWebhookHistory from "../AdminWebhookHistory";
import AdminQuietHours from "../AdminQuietHours";
import AdminWebhookAdvanced from "../AdminWebhookAdvanced";
import AdminWebhookAnalytics from "../AdminWebhookAnalytics";
import AdminBulkWebhook from "../AdminBulkWebhook";

const CommsHub = () => (
  <HubShell
    title="Communication"
    description="Discord webhooks, daily/weekly reports, delivery history and quiet hours."
    tabs={[
      { key: "routing", label: "Webhook routing", icon: BellRing, render: () => <AdminWebhookNotifications /> },
      { key: "discord", label: "Discord webhooks", icon: Webhook, render: () => <AdminDiscordWebhook /> },
      { key: "tester", label: "Webhook tester", icon: Send, render: () => <AdminWebhookTester /> },
      { key: "bulk", label: "Bulk tester", icon: Layers, render: () => <AdminBulkWebhook /> },
      { key: "advanced", label: "Advanced", icon: ShieldAlert, render: () => <AdminWebhookAdvanced /> },
      { key: "daily", label: "Daily report", icon: Mail, render: () => <AdminDailyReport /> },
      { key: "weekly", label: "Weekly digest", icon: CalendarRange, render: () => <AdminWeeklyDigest /> },
      { key: "history", label: "Send history", icon: HistoryIcon, render: () => <AdminWebhookHistory /> },
      { key: "analytics", label: "Webhook analytics", icon: BarChart3, render: () => <AdminWebhookAnalytics /> },
      { key: "quiet", label: "Quiet hours", icon: Moon, render: () => <AdminQuietHours /> },
      { key: "notifications", label: "Notifications", icon: Bell, render: () => <AdminNotifications /> },
    ]}
  />
);

export default CommsHub;
