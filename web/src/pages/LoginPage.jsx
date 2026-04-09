import { Link, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import AuthShell from "../components/AuthShell";
import { useAuth } from "../hooks/useAuth";

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleLogin(values) {
    const data = await login(values);
    navigate(data.user.role === "admin" ? "/admin" : "/dashboard");
  }

  return (
    <AuthShell
      title="Login"
      subtitle="Sign in to your account to continue with your planner."
      footer={
        <>
          New here?{" "}
          <Link to="/register" className="font-semibold text-cyan-200">
            Create account
          </Link>
        </>
      }
    >
      <AuthForm
        submitLabel="Login"
        onSubmit={handleLogin}
        fields={[
          {
            name: "email",
            label: "Email",
            type: "email",
            placeholder: "you@example.com",
            rules: { required: true },
          },
          {
            name: "password",
            label: "Password",
            type: "password",
            placeholder: "Enter your password",
            rules: { required: true },
          },
        ]}
      />
    </AuthShell>
  );
}

export default LoginPage;
