import { Link, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import AuthShell from "../components/AuthShell";
import { useAuth } from "../hooks/useAuth";

function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  async function handleRegister(values) {
    await registerUser(values);
    navigate("/dashboard");
  }

  return (
    <AuthShell
      title="Register"
      subtitle="Create a new account to save your study planning across sessions."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-cyan-200">
            Login here
          </Link>
        </>
      }
    >
      <AuthForm
        submitLabel="Create Account"
        onSubmit={handleRegister}
        fields={[
          {
            name: "name",
            label: "Full Name",
            type: "text",
            placeholder: "Abhay Sharma",
            rules: { required: true },
          },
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
            placeholder: "Minimum 6 characters",
            rules: { required: true, minLength: 6 },
          },
        ]}
      />
    </AuthShell>
  );
}

export default RegisterPage;
