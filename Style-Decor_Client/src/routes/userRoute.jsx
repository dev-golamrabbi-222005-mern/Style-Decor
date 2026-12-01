import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import useDefineRole from "../hooks/useDefineRole";

const UserRoute = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const { role, isLoading } = useDefineRole();
  const location = useLocation();

  if (authLoading || isLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth/login" state={location.pathname} replace />;
  }

  if (role !== "user") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default UserRoute;
