import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";
import LandingPage from "./pages/LandingPage";
import DashboardPage from "./pages/DashboardPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import { useAuth } from "./hooks/useAuth";

function HomePage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen bg-[var(--bg)]" />;
  }

  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return <LandingPage user={user} />;
}

function App() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-white">
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/login"
          element={
            <PublicRoute restrictedTo="user">
              <LoginPage />
            </PublicRoute>
          }
        />
        <Route
          path="/admin/login"
          element={
            <PublicRoute restrictedTo="admin">
              <AdminLoginPage />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute restrictedTo="user">
              <RegisterPage />
            </PublicRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <Navigate to="/dashboard/planner" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/focus"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <DashboardPage section="focus-timer" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/reports"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <DashboardPage section="student-report" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/analytics"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <DashboardPage section="analytics" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/planner"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <DashboardPage section="planner" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/feedback"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <DashboardPage section="feedback" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
