import HubShell from "./HubShell";
import { Type, FileText, Megaphone, Clock, Users, Image, Newspaper, Terminal, Flag, Brain, Calendar } from "lucide-react";
import AdminHero from "../AdminHero";
import AdminFaq from "../AdminFaq";
import AdminAnnouncement from "../AdminAnnouncement";
import AdminChangelog from "../AdminChangelog";
import AdminTeam from "../AdminTeam";
import AdminLogo from "../AdminLogo";
import AdminBlog from "../AdminBlog";
import AdminCommands from "../AdminCommands";
import AdminFeatureFlags from "../AdminFeatureFlags";
import AdminKnowledge from "../AdminKnowledge";
import AdminBroadcastSchedule from "../AdminBroadcastSchedule";

const ContentHub = () => (
  <HubShell
    title="Content"
    description="Manage everything users see — pages, posts, commands and feature flags."
    tabs={[
      { key: "hero", label: "Hero", icon: Type, render: () => <AdminHero /> },
      { key: "commands", label: "Commands", icon: Terminal, render: () => <AdminCommands /> },
      { key: "changelog", label: "Changelog", icon: Clock, render: () => <AdminChangelog /> },
      { key: "blog", label: "Blog", icon: Newspaper, render: () => <AdminBlog /> },
      { key: "faq", label: "FAQ", icon: FileText, render: () => <AdminFaq /> },
      { key: "announcement", label: "Announcement", icon: Megaphone, render: () => <AdminAnnouncement /> },
      { key: "broadcasts", label: "Scheduled broadcasts", icon: Calendar, render: () => <AdminBroadcastSchedule /> },
      { key: "team", label: "Team", icon: Users, render: () => <AdminTeam /> },
      { key: "logo", label: "Logo", icon: Image, render: () => <AdminLogo /> },
      { key: "flags", label: "Feature flags", icon: Flag, render: () => <AdminFeatureFlags /> },
      { key: "ai-knowledge", label: "AI Knowledge", icon: Brain, render: () => <AdminKnowledge /> },
    ]}
  />
);

export default ContentHub;
