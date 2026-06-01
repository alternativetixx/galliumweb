import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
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
import VisitorEnhancements from "./components/VisitorEnhancements";
import VisitorFeatures from "./components/VisitorFeatures";
import VisitorPlus from "./components/VisitorPlus";
import VisitorMega from "./components/VisitorMega";
import VisitorPolish from "./components/VisitorPolish";
import VisitorUltra from "./components/VisitorUltra";
import VisitorPro from "./components/VisitorPro";
import VisitorMax from "./components/VisitorMax";
import VisitorPrime from "./components/VisitorPrime";
import GraphicalView from "./components/GraphicalView";
import AiChatWidget from "./components/AiChatWidget";
import BookmarkButton from "./components/BookmarkButton";
import WhatsNewBadge from "./components/WhatsNewBadge";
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
import CasePage from "./pages/CasePage";

import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";

// 8 hub pages
import MonitoringHub from "./pages/admin/hubs/MonitoringHub";
import ContentHub from "./pages/admin/hubs/ContentHub";
import AppearanceHub from "./pages/admin/hubs/AppearanceHub";
import CommsHub from "./pages/admin/hubs/CommsHub";
import SecurityHub from "./pages/admin/hubs/SecurityHub";
import CasesHub from "./pages/admin/hubs/CasesHub";
import AnalyticsHub from "./pages/admin/hubs/AnalyticsHub";
import SystemHub from "./pages/admin/hubs/SystemHub";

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

// Legacy admin routes → consolidated hubs (with optional ?tab=...)
const legacyRedirects: Array<[string, string]> = [
  ["/admin/uptime",                "/admin/monitoring?tab=uptime"],
  ["/admin/uptime-history",        "/admin/monitoring?tab=history"],
  ["/admin/bot-status",            "/admin/monitoring?tab=bot"],
  ["/admin/incidents",             "/admin/cases?tab=incidents"],
  ["/admin/error-log",             "/admin/monitoring?tab=errors"],
  ["/admin/status-badge",          "/admin/monitoring?tab=badge"],
  ["/admin/api-health",            "/admin/monitoring?tab=uptime"],
  ["/admin/external-health",       "/admin/monitoring?tab=uptime"],

  ["/admin/hero",                  "/admin/content?tab=hero"],
  ["/admin/commands",              "/admin/content?tab=commands"],
  ["/admin/changelog",             "/admin/content?tab=changelog"],
  ["/admin/blog",                  "/admin/content?tab=blog"],
  ["/admin/faq",                   "/admin/content?tab=faq"],
  ["/admin/announcement",          "/admin/content?tab=announcement"],
  ["/admin/team",                  "/admin/content?tab=team"],
  ["/admin/logo",                  "/admin/content?tab=logo"],
  ["/admin/feature-flags",         "/admin/content?tab=flags"],

  ["/admin/theme",                 "/admin/appearance?tab=theme"],
  ["/admin/seo",                   "/admin/appearance?tab=seo"],
  ["/admin/nav-links",             "/admin/appearance?tab=nav"],
  ["/admin/footer",                "/admin/appearance?tab=footer"],
  ["/admin/social-links",          "/admin/appearance?tab=social"],
  ["/admin/privacy-links",         "/admin/appearance?tab=privacy"],
  ["/admin/custom-css",            "/admin/appearance?tab=css"],

  ["/admin/discord-webhook",       "/admin/comms?tab=discord"],
  ["/admin/webhook-notifications", "/admin/comms?tab=routing"],
  ["/admin/webhook-tester",        "/admin/comms?tab=tester"],
  ["/admin/notifications",         "/admin/comms?tab=notifications"],
  ["/admin/daily-report",          "/admin/comms?tab=daily"],
  ["/admin/weekly-digest",         "/admin/comms?tab=weekly"],

  ["/admin/activity-log",          "/admin/security?tab=activity"],
  ["/admin/sessions",              "/admin/security?tab=sessions"],
  ["/admin/login-history",         "/admin/security?tab=logins"],
  ["/admin/2fa",                   "/admin/security?tab=2fa"],
  ["/admin/password",              "/admin/security?tab=password"],
  ["/admin/api-keys",              "/admin/security?tab=api-keys"],
  ["/admin/confirm-settings",      "/admin/security?tab=confirms"],

  ["/admin/case-search",           "/admin/cases?tab=search"],
  ["/admin/audit-export",          "/admin/cases?tab=audit"],
  ["/admin/maintenance",           "/admin/cases?tab=maintenance-mode"],
  ["/admin/maintenance-windows",   "/admin/cases?tab=maintenance"],

  ["/admin/page-views",            "/admin/analytics?tab=views"],
  ["/admin/visitors",              "/admin/analytics?tab=visitors"],
  ["/admin/stats",                 "/admin/analytics?tab=stats"],

  ["/admin/backup",                "/admin/system?tab=backup"],
  ["/admin/export",                "/admin/system?tab=export"],
  ["/admin/cron-jobs",             "/admin/system?tab=cron"],
  ["/admin/retention",             "/admin/system?tab=retention"],
];

const AppLayout = () => {
  const location = useLocation();
  usePageView();
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <RouteSeo />
      <CustomCssInjector />
      {!isAdmin && <ParticleField />}
      {!isAdmin && <Navbar />}
      {!isAdmin && <AnnouncementBanner />}
      {!isAdmin && <ScrollToTop />}
      {!isAdmin && <PublicCommandPalette />}
      {!isAdmin && <VisitorEnhancements />}
      {!isAdmin && <VisitorFeatures />}
      {!isAdmin && <VisitorPlus />}
      {!isAdmin && <VisitorMega />}
      {!isAdmin && <VisitorPolish />}
      {!isAdmin && <VisitorUltra />}
      {!isAdmin && <VisitorPro />}
      {!isAdmin && <VisitorMax />}
      {!isAdmin && <VisitorPrime />}
      {!isAdmin && <AiChatWidget />}
      {!isAdmin && <BookmarkButton />}
      {!isAdmin && <WhatsNewBadge />}
      <GraphicalView />
      <PageTransition>
        <main id="main-content">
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

          <Route path="/admin/monitoring" element={<MonitoringHub />} />
          <Route path="/admin/content" element={<ContentHub />} />
          <Route path="/admin/appearance" element={<AppearanceHub />} />
          <Route path="/admin/comms" element={<CommsHub />} />
          <Route path="/admin/security" element={<SecurityHub />} />
          <Route path="/admin/cases" element={<CasesHub />} />
          <Route path="/admin/analytics" element={<AnalyticsHub />} />
          <Route path="/admin/system" element={<SystemHub />} />

          {legacyRedirects.map(([from, to]) => (
            <Route key={from} path={from} element={<Navigate to={to} replace />} />
          ))}

          <Route path="*" element={<NotFound />} />
        </Routes>
        </main>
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
