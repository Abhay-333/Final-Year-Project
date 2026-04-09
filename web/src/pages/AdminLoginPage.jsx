import { Link, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import AuthShell from "../components/AuthShell";
import { useAuth } from "../hooks/useAuth";

function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  async function handleLogin(values) {
    await adminLogin(values);
    navigate("/admin");
  }

  return (
    <AuthShell
      title="Admin Login"
      subtitle="Sign in to the admin workspace to manage users, sessions, and platform analytics."
      footer={(
        <>
          Looking for the student portal?{" "}
          <Link to="/login" className="font-semibold text-cyan-200">
            Go to user login
          </Link>
        </>
      )}
    >
      <AuthForm
        submitLabel="Login as Admin"
        onSubmit={handleLogin}
        fields={[
          {
            name: "email",
            label: "Admin Email",
            type: "email",
            placeholder: "admin@example.com",
            rules: { required: true },
          },
          {
            name: "password",
            label: "Password",
            type: "password",
            placeholder: "Enter admin password",
            rules: { required: true },
          },
        ]}
      />
    </AuthShell>
  );
}

export default AdminLoginPage;
