import HubShell from "./HubShell";
import { Webhook, BellRing, Bell, Mail, CalendarRange, Send } from "lucide-react";
import AdminDiscordWebhook from "../AdminDiscordWebhook";
import AdminWebhookNotifications from "../AdminWebhookNotifications";
import AdminWebhookTester from "../AdminWebhookTester";
import AdminNotifications from "../AdminNotifications";
import AdminSubscribers from "../AdminSubscribers";
import AdminDailyReport from "../AdminDailyReport";
import AdminWeeklyDigest from "../AdminWeeklyDigest";

const CommsHub = () => (
  <HubShell
    title="Communication"
    description="Discord webhooks, email subscribers, daily/weekly reports and notifications."
    tabs={[
      { key: "routing", label: "Webhook routing", icon: BellRing, render: () => <AdminWebhookNotifications /> },
      { key: "discord", label: "Discord webhooks", icon: Webhook, render: () => <AdminDiscordWebhook /> },
      { key: "tester", label: "Webhook tester", icon: Send, render: () => <AdminWebhookTester /> },
      { key: "daily", label: "Daily report", icon: Mail, render: () => <AdminDailyReport /> },
      { key: "weekly", label: "Weekly digest", icon: CalendarRange, render: () => <AdminWeeklyDigest /> },
      { key: "subs", label: "Subscribers", icon: Mail, render: () => <AdminSubscribers /> },
      { key: "notifications", label: "Notifications", icon: Bell, render: () => <AdminNotifications /> },
    ]}
  />
);

export default CommsHub;
