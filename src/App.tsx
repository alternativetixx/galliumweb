import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import CustomCursor from "./components/CustomCursor";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import AnnouncementBanner from "./components/AnnouncementBanner";
import MaintenanceGate from "./components/MaintenanceGate";
import CustomCssInjector from "./components/CustomCssInjector";
import ParticleField from "./components/ParticleField";
import ScrollToTop from "./components/ScrollToTop";
import PageTransition from "./components/PageTransition";
import PageSeo from "./components/PageSeo";
import PublicCommandPalette from "./components/PublicCommandPalette";
import { usePageView } from "./hooks/usePageView";

import Index from "./pages/Index";
import Commands from "./pages/Commands";
import Docs from "./pages/Docs";
import About from "./pages/About";
import Support from "./pages/Support";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import StatusPage from "./pages/Status";
import Blog from "./pages/Blog";
import NotFound from "./pages/NotFound";

import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminCommands from "./pages/admin/AdminCommands";
import AdminUptime from "./pages/admin/AdminUptime";
import AdminBotStatus from "./pages/admin/AdminBotStatus";
import AdminStats from "./pages/admin/AdminStats";
import AdminFeatureFlags from "./pages/admin/AdminFeatureFlags";
import AdminHero from "./pages/admin/AdminHero";
import AdminFaq from "./pages/admin/AdminFaq";
import AdminAnnouncement from "./pages/admin/AdminAnnouncement";
import AdminChangelog from "./pages/admin/AdminChangelog";
import AdminTeam from "./pages/admin/AdminTeam";
import AdminTheme from "./pages/admin/AdminTheme";
import AdminSeo from "./pages/admin/AdminSeo";
import AdminSocialLinks from "./pages/admin/AdminSocialLinks";
import AdminFooter from "./pages/admin/AdminFooter";
import AdminNavLinks from "./pages/admin/AdminNavLinks";
import AdminPrivacyLinks from "./pages/admin/AdminPrivacyLinks";
import AdminPageViews from "./pages/admin/AdminPageViews";
import AdminUptimeHistory from "./pages/admin/AdminUptimeHistory";
import AdminApiHealth from "./pages/admin/AdminApiHealth";
import AdminErrorLog from "./pages/admin/AdminErrorLog";
import AdminVisitors from "./pages/admin/AdminVisitors";
import AdminActivityLog from "./pages/admin/AdminActivityLog";
import AdminSessions from "./pages/admin/AdminSessions";
import Admin2fa from "./pages/admin/Admin2fa";
import AdminPassword from "./pages/admin/AdminPassword";
import AdminLoginHistory from "./pages/admin/AdminLoginHistory";
import AdminDiscordWebhook from "./pages/admin/AdminDiscordWebhook";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminMaintenance from "./pages/admin/AdminMaintenance";
import AdminApiKeys from "./pages/admin/AdminApiKeys";
import AdminExport from "./pages/admin/AdminExport";
import AdminBackup from "./pages/admin/AdminBackup";
import AdminCustomCss from "./pages/admin/AdminCustomCss";
import AdminLogo from "./pages/admin/AdminLogo";
import AdminWebhookNotifications from "./pages/admin/AdminWebhookNotifications";
import AdminIncidents from "./pages/admin/AdminIncidents";
import AdminMaintenanceWindows from "./pages/admin/AdminMaintenanceWindows";
import AdminBlog from "./pages/admin/AdminBlog";
import AdminSubscribers from "./pages/admin/AdminSubscribers";
import AdminConfirmSettings from "./pages/admin/AdminConfirmSettings";
import AdminExternalHealth from "./pages/admin/AdminExternalHealth";
import AdminCronJobs from "./pages/admin/AdminCronJobs";
import AdminCaseSearch from "./pages/admin/AdminCaseSearch";
import AdminDailyReport from "./pages/admin/AdminDailyReport";
import CasePage from "./pages/CasePage";
import AdminAuditExport from "./pages/admin/AdminAuditExport";
import AdminRetention from "./pages/admin/AdminRetention";
import AdminStatusBadge from "./pages/admin/AdminStatusBadge";
import AdminWeeklyDigest from "./pages/admin/AdminWeeklyDigest";
import AdminWebhookTester from "./pages/admin/AdminWebhookTester";

const queryClient = new QueryClient();

const routeSeoMap: Record<string, { pageKey: string; title: string; description: string; path: string }> = {
  "/": { pageKey: "home", title: "Gallium - The All-in-One Discord Bot", description: "Gallium is a powerful Discord bot with moderation, utility, economy, and fun commands.", path: "/" },
  "/commands": { pageKey: "commands", title: "Commands | Gallium", description: "Browse Gallium commands and features.", path: "/commands" },
  "/docs": { pageKey: "docs", title: "Docs | Gallium", description: "Documentation and FAQs for Gallium.", path: "/docs" },
  "/about": { pageKey: "about", title: "About | Gallium", description: "Learn more about Gallium.", path: "/about" },
  "/support": { pageKey: "support", title: "Support | Gallium", description: "Get help and support for Gallium.", path: "/support" },
  "/privacy": { pageKey: "privacy", title: "Privacy Policy | Gallium", description: "Read the Gallium privacy policy.", path: "/privacy" },
  "/terms": { pageKey: "terms", title: "Terms of Service | Gallium", description: "Read the Gallium terms of service.", path: "/terms" },
  "/status": { pageKey: "status", title: "Status | Gallium", description: "Live status, uptime, and incidents for Gallium.", path: "/status" },
  "/blog": { pageKey: "blog", title: "Blog | Gallium", description: "Latest Gallium updates and announcements.", path: "/blog" },
};

const RouteSeo = () => {
  const location = useLocation();
  if (location.pathname.startsWith("/admin")) return null;
  const config = routeSeoMap[location.pathname] || { pageKey: "notfound", title: "Gallium", description: "Gallium website", path: location.pathname };
  return <PageSeo {...config} />;
};

const AppLayout = () => {
  const location = useLocation();
  usePageView();
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <>
      <RouteSeo />
      <CustomCssInjector />
      {!isAdmin && <ParticleField />}
      {!isAdmin && <Navbar />}
      {!isAdmin && <AnnouncementBanner />}
      {!isAdmin && <ScrollToTop />}
      {!isAdmin && <PublicCommandPalette />}
      <PageTransition>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/commands" element={<Commands />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="/about" element={<About />} />
          <Route path="/support" element={<Support />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/case/:code" element={<CasePage />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/commands" element={<AdminCommands />} />
          <Route path="/admin/uptime" element={<AdminUptime />} />
          <Route path="/admin/bot-status" element={<AdminBotStatus />} />
          <Route path="/admin/stats" element={<AdminStats />} />
          <Route path="/admin/feature-flags" element={<AdminFeatureFlags />} />
          <Route path="/admin/hero" element={<AdminHero />} />
          <Route path="/admin/faq" element={<AdminFaq />} />
          <Route path="/admin/announcement" element={<AdminAnnouncement />} />
          <Route path="/admin/changelog" element={<AdminChangelog />} />
          <Route path="/admin/team" element={<AdminTeam />} />
          <Route path="/admin/theme" element={<AdminTheme />} />
          <Route path="/admin/seo" element={<AdminSeo />} />
          <Route path="/admin/social-links" element={<AdminSocialLinks />} />
          <Route path="/admin/footer" element={<AdminFooter />} />
          <Route path="/admin/nav-links" element={<AdminNavLinks />} />
          <Route path="/admin/privacy-links" element={<AdminPrivacyLinks />} />
          <Route path="/admin/page-views" element={<AdminPageViews />} />
          <Route path="/admin/uptime-history" element={<AdminUptimeHistory />} />
          <Route path="/admin/api-health" element={<AdminApiHealth />} />
          <Route path="/admin/error-log" element={<AdminErrorLog />} />
          <Route path="/admin/visitors" element={<AdminVisitors />} />
          <Route path="/admin/activity-log" element={<AdminActivityLog />} />
          <Route path="/admin/sessions" element={<AdminSessions />} />
          <Route path="/admin/2fa" element={<Admin2fa />} />
          <Route path="/admin/password" element={<AdminPassword />} />
          <Route path="/admin/login-history" element={<AdminLoginHistory />} />
          <Route path="/admin/discord-webhook" element={<AdminDiscordWebhook />} />
          <Route path="/admin/notifications" element={<AdminNotifications />} />
          <Route path="/admin/maintenance" element={<AdminMaintenance />} />
          <Route path="/admin/api-keys" element={<AdminApiKeys />} />
          <Route path="/admin/export" element={<AdminExport />} />
          <Route path="/admin/backup" element={<AdminBackup />} />
          <Route path="/admin/custom-css" element={<AdminCustomCss />} />
          <Route path="/admin/logo" element={<AdminLogo />} />
          <Route path="/admin/webhook-notifications" element={<AdminWebhookNotifications />} />
          <Route path="/admin/incidents" element={<AdminIncidents />} />
          <Route path="/admin/maintenance-windows" element={<AdminMaintenanceWindows />} />
          <Route path="/admin/blog" element={<AdminBlog />} />
          <Route path="/admin/subscribers" element={<AdminSubscribers />} />
          <Route path="/admin/confirm-settings" element={<AdminConfirmSettings />} />
          <Route path="/admin/external-health" element={<AdminExternalHealth />} />
          <Route path="/admin/cron-jobs" element={<AdminCronJobs />} />
          <Route path="/admin/case-search" element={<AdminCaseSearch />} />
          <Route path="/admin/daily-report" element={<AdminDailyReport />} />
          <Route path="/admin/audit-export" element={<AdminAuditExport />} />
          <Route path="/admin/retention" element={<AdminRetention />} />
          <Route path="/admin/status-badge" element={<AdminStatusBadge />} />
          <Route path="/admin/weekly-digest" element={<AdminWeeklyDigest />} />
          <Route path="/admin/webhook-tester" element={<AdminWebhookTester />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </PageTransition>
      {!isAdmin && <Footer />}
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <CustomCursor />
        <MaintenanceGate>
          <AppLayout />
        </MaintenanceGate>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
