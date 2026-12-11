import { LiveDataBoundary } from "../context/LiveDataContext.jsx";
import { Route, Routes } from "react-router-dom";
import { PATHS } from "./paths.js";

// Route guards
import ProtectedRoute from "./ProtectedRoute.jsx";
import AdminRoute from "./AdminRoute.jsx";
import GuestRoute from "./GuestRoute.jsx";

// Layouts
import PublicLayout from "../layouts/PublicLayout.jsx";
import UserLayout from "../layouts/UserLayout.jsx";
import AdminLayout from "../layouts/AdminLayout.jsx";

// Public pages
import HomePage from "../pages/public/HomePage.jsx";
import MapPage from "../pages/public/MapPage.jsx";
import ResourceDetailsPage from "../pages/public/ResourceDetailsPage.jsx";
import HazardDetailsPage from "../pages/public/HazardDetailsPage.jsx";
import LoginPage from "../pages/public/LoginPage.jsx";
import RegisterPage from "../pages/public/RegisterPage.jsx";
import UnauthorizedPage from "../pages/public/UnauthorizedPage.jsx";
import NotFoundPage from "../pages/public/NotFoundPage.jsx";

// Registered user pages
import DashboardPage from "../pages/user/DashboardPage.jsx";
import ReportHazardPage from "../pages/user/ReportHazardPage.jsx";
import MyReportsPage from "../pages/user/MyReportsPage.jsx";
import UpdateHazardPage from "../pages/user/UpdateHazardPage.jsx";
import ProfilePage from "../pages/user/ProfilePage.jsx";

// Administrator pages
import AdminDashboardPage from "../pages/admin/AdminDashboardPage.jsx";
import ManageResourcesPage from "../pages/admin/ManageResourcesPage.jsx";
import ResourceFormPage from "../pages/admin/ResourceFormPage.jsx";
import ManageHazardsPage from "../pages/admin/ManageHazardsPage.jsx";
import OutdatedReportsPage from "../pages/admin/OutdatedReportsPage.jsx";
import ReviewHazardPage from "../pages/admin/ReviewHazardPage.jsx";
import ManageUsersPage from "../pages/admin/ManageUsersPage.jsx";
import UserDetailsPage from "../pages/admin/UserDetailsPage.jsx";
import ActivityLogPage from "../pages/admin/ActivityLogPage.jsx";

// The full route table, grouped by layout (architecture doc, Part 3).
// A <Route> without a path is a "wrapper": it renders a guard or layout,
// and the child routes appear inside its <Outlet />.
function AppRoutes() {
  return (
    <Routes>
      {/* 1. Public pages: anyone can open these */}
      <Route element={<PublicLayout />}>
        <Route path={PATHS.HOME} element={<LiveDataBoundary kind="explore"><HomePage /></LiveDataBoundary>} />
        <Route path={PATHS.MAP} element={<LiveDataBoundary kind="explore"><MapPage /></LiveDataBoundary>} />
        <Route path={PATHS.RESOURCE_DETAILS} element={<LiveDataBoundary kind="resource"><ResourceDetailsPage /></LiveDataBoundary>} />
        <Route path={PATHS.HAZARD_DETAILS} element={<LiveDataBoundary kind="hazard"><HazardDetailsPage /></LiveDataBoundary>} />
        <Route path={PATHS.UNAUTHORIZED} element={<UnauthorizedPage />} />

        {/* Login and register: only for people who are NOT logged in */}
        <Route element={<GuestRoute />}>
          <Route path={PATHS.LOGIN} element={<LoginPage />} />
          <Route path={PATHS.REGISTER} element={<RegisterPage />} />
        </Route>

        <Route path={PATHS.NOT_FOUND} element={<NotFoundPage />} />
      </Route>

      {/* 2. Registered user pages: must be logged in (user or admin) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<UserLayout />}>
          <Route path={PATHS.DASHBOARD} element={<LiveDataBoundary kind="workspace"><DashboardPage /></LiveDataBoundary>} />
          <Route path={PATHS.REPORT_HAZARD} element={<LiveDataBoundary kind="createHazard"><ReportHazardPage /></LiveDataBoundary>} />
          <Route path={PATHS.MY_REPORTS} element={<LiveDataBoundary kind="mine"><MyReportsPage /></LiveDataBoundary>} />
          <Route path={PATHS.UPDATE_HAZARD} element={<LiveDataBoundary kind="hazard"><UpdateHazardPage /></LiveDataBoundary>} />
          <Route path={PATHS.PROFILE} element={<ProfilePage />} />
        </Route>
      </Route>

      {/* 3. Administrator pages: must be logged in with role "admin" */}
      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route path={PATHS.ADMIN_DASHBOARD} element={<LiveDataBoundary kind="adminDashboard"><AdminDashboardPage /></LiveDataBoundary>} />
          <Route path={PATHS.ADMIN_RESOURCES} element={<LiveDataBoundary kind="adminResources"><ManageResourcesPage /></LiveDataBoundary>} />
          <Route path={PATHS.ADMIN_RESOURCE_NEW} element={<LiveDataBoundary kind="resourceForm"><ResourceFormPage /></LiveDataBoundary>} />
          <Route path={PATHS.ADMIN_RESOURCE_EDIT} element={<LiveDataBoundary kind="resourceForm"><ResourceFormPage /></LiveDataBoundary>} />
          <Route path={PATHS.ADMIN_HAZARDS} element={<LiveDataBoundary kind="adminHazards"><ManageHazardsPage /></LiveDataBoundary>} />
          {/* "outdated" is listed before ":hazardId" on purpose */}
          <Route path={PATHS.ADMIN_HAZARDS_OUTDATED} element={<LiveDataBoundary kind="outdated"><OutdatedReportsPage /></LiveDataBoundary>} />
          <Route path={PATHS.ADMIN_HAZARD_REVIEW} element={<LiveDataBoundary kind="review"><ReviewHazardPage /></LiveDataBoundary>} />
          <Route path={PATHS.ADMIN_USERS} element={<ManageUsersPage />} />
          <Route path={PATHS.ADMIN_USER_DETAILS} element={<UserDetailsPage />} />
          <Route path={PATHS.ADMIN_ACTIVITY} element={<LiveDataBoundary kind="activity"><ActivityLogPage /></LiveDataBoundary>} />
        </Route>
      </Route>
    </Routes>
  );
}

export default AppRoutes;