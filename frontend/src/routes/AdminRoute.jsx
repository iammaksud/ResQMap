import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { PATHS } from "./paths.js";
import Spinner from "../components/common/Spinner.jsx";

// Lets only admins through.
// Guests go to /login; logged-in non-admins go to /unauthorized.
function AdminRoute() {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner fullScreen size="lg" label="Checking your access..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to={PATHS.LOGIN} replace state={{ from: location }} />;
  }

  if (!isAdmin) {
    return <Navigate to={PATHS.UNAUTHORIZED} replace />;
  }

  return <Outlet />;
}

export default AdminRoute;