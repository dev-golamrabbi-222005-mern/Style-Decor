import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";

const RouteSpinner = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
    <span className="loading loading-spinner loading-lg text-primary" />
    <p className="text-sm text-slate-500 font-medium">Verifying your session...</p>
  </div>
);

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <RouteSpinner />;
  }

  if (!user) {
    return <Navigate state={location.pathname} to="/auth/login" replace />;
  }

  return children;
};

export default PrivateRoute;
