import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { PATHS } from "./paths.js";
import Spinner from "../components/common/Spinner.jsx";

// For /login and /register only.
// Someone who is already logged in is sent to their dashboard instead.
function GuestRoute() {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) {
    return <Spinner fullScreen size="lg" label="Checking your access..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? PATHS.ADMIN_DASHBOARD : PATHS.DASHBOARD} replace />;
  }

  return <Outlet />;
}

export default GuestRoute;