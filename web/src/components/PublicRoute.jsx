import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

function PublicRoute({ children, restrictedTo = null }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-[calc(100vh-81px)] items-center justify-center text-zinc-300">
        Loading...
      </div>
    );
  }

  if (user) {
    const target =
      restrictedTo && restrictedTo !== user.role
        ? user.role === "admin"
          ? "/admin"
          : "/dashboard"
        : user.role === "admin"
          ? "/admin"
          : "/dashboard";
    return <Navigate to={target} replace />;
  }

  return children;
}

export default PublicRoute;
