import HubShell from "./HubShell";
import { Settings, Search, Link2, Globe, Navigation, Shield, Code } from "lucide-react";
import AdminTheme from "../AdminTheme";
import AdminSeo from "../AdminSeo";
import AdminSocialLinks from "../AdminSocialLinks";
import AdminFooter from "../AdminFooter";
import AdminNavLinks from "../AdminNavLinks";
import AdminPrivacyLinks from "../AdminPrivacyLinks";
import AdminCustomCss from "../AdminCustomCss";

const AppearanceHub = () => (
  <HubShell
    title="Appearance & SEO"
    description="Theming, navigation, footer, SEO metadata and custom CSS."
    tabs={[
      { key: "theme", label: "Theme", icon: Settings, render: () => <AdminTheme /> },
      { key: "seo", label: "SEO", icon: Search, render: () => <AdminSeo /> },
      { key: "nav", label: "Nav links", icon: Navigation, render: () => <AdminNavLinks /> },
      { key: "footer", label: "Footer", icon: Globe, render: () => <AdminFooter /> },
      { key: "social", label: "Social links", icon: Link2, render: () => <AdminSocialLinks /> },
      { key: "privacy", label: "Privacy/TOS", icon: Shield, render: () => <AdminPrivacyLinks /> },
      { key: "css", label: "Custom CSS", icon: Code, render: () => <AdminCustomCss /> },
    ]}
  />
);

export default AppearanceHub;
