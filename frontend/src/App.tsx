import { Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import { AdminProvider } from "./admin/AdminContext";
import AdminShell from "./admin/AdminShell";
import AdminLayout from "./admin/AdminLayout";
import AdminLogin from "./admin/AdminLogin";
import Overview from "./admin/pages/Overview";
import WebsiteEditor from "./admin/pages/WebsiteEditor";
import FeaturesManager from "./admin/pages/FeaturesManager";
import RulesManager from "./admin/pages/RulesManager";
import FaqManager from "./admin/pages/FaqManager";
import AnnouncementsManager from "./admin/pages/AnnouncementsManager";
import StaffManager from "./admin/pages/StaffManager";
import SocialManager from "./admin/pages/SocialManager";
import BrandingEditor from "./admin/pages/BrandingEditor";
import SeoEditor from "./admin/pages/SeoEditor";
import ActivityLogs from "./admin/pages/ActivityLogs";
import AdminAccounts from "./admin/pages/AdminAccounts";
import SecuritySettings from "./admin/pages/SecuritySettings";
import HomepageEditor from "./admin/pages/HomepageEditor";
import MediaLibrary from "./admin/pages/MediaLibrary";
import ServerEditor from "./admin/pages/ServerEditor";
import PfpManager from "./admin/pages/PfpManager";
import { ToastHost } from "./lib/toast";

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminProvider><AdminShell /></AdminProvider>}>
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Overview />} />
            <Route path="site" element={<WebsiteEditor />} />
            <Route path="homepage" element={<HomepageEditor />} />
            <Route path="branding" element={<BrandingEditor />} />
            <Route path="server" element={<ServerEditor />} />
            <Route path="announcements" element={<AnnouncementsManager />} />
            <Route path="staff" element={<StaffManager />} />
            <Route path="features" element={<FeaturesManager />} />
            <Route path="rules" element={<RulesManager />} />
            <Route path="faq" element={<FaqManager />} />
            <Route path="social" element={<SocialManager />} />
            <Route path="seo" element={<SeoEditor />} />
            <Route path="media" element={<MediaLibrary />} />
            <Route path="pfp" element={<PfpManager />} />
            <Route path="accounts" element={<AdminAccounts />} />
            <Route path="activity" element={<ActivityLogs />} />
            <Route path="security" element={<SecuritySettings />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastHost />
    </>
  );
}