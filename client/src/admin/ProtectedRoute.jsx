import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAdminAuth } from "./AuthContext";

export default function ProtectedRoute() {
  const { admin, loading } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="adm-splash">
        <span className="adm-spinner" aria-label="Loading" />
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}