import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { PATHS } from "./paths.js";
import Spinner from "../components/common/Spinner.jsx";

// Lets only logged-in users (role "user" or "admin") through.
// Guests are sent to /login, and the page they wanted is remembered in `state.from`.
function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner fullScreen size="lg" label="Checking your access..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to={PATHS.LOGIN} replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default ProtectedRoute;