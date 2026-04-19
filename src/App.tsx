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

const queryClient = new QueryClient();

const AppLayout = () => {
  const location = useLocation();
  usePageView();
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <>
      <CustomCssInjector />
      {!isAdmin && <ParticleField />}
      {!isAdmin && <Navbar />}
      {!isAdmin && <AnnouncementBanner />}
      {!isAdmin && <ScrollToTop />}
      <PageTransition>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Index />} />
        <Route path="/commands" element={<Commands />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="/about" element={<About />} />
        <Route path="/support" element={<Support />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/status" element={<StatusPage />} />
        <Route path="/blog" element={<Blog />} />

        {/* Admin */}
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
