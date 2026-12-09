import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../authContext";
import AppLoadingState from "./AppLoadingState";

export default function RequireAuth({ children }) {
  const { currUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AppLoadingState />;
  }

  if (!currUser) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  return children;
}
