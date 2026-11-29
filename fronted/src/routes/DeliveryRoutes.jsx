
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/auth/useAuth";

const DeliveryRoute = ({ children }) => {
  const { user, userLoading } = useAuth();

  if (userLoading) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Checking session...</div>;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "delivery") {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default DeliveryRoute;
