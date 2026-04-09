import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

function ProtectedRoute({ children, allowedRoles = ["user", "admin"] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-[calc(100vh-81px)] items-center justify-center text-zinc-300">
        Checking your session...
      </div>
    );
  }

  if (!user) {
    const fallbackLogin = allowedRoles.includes("admin") && !allowedRoles.includes("user")
      ? "/admin/login"
      : "/login";
    return <Navigate to={fallbackLogin} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  return children;
}

export default ProtectedRoute;
