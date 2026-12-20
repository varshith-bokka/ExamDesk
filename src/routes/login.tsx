import { createFileRoute, Link } from "@tanstack/react-router";

import { AuthLayout } from "@/components/app/auth-layout";
import { LoginForm } from "@/components/app/login-form";
import { DEMO_STUDENT } from "@/lib/api/seed";
import { redirectIfSignedIn } from "@/lib/auth";
import { pageHead } from "@/lib/brand";

export const Route = createFileRoute("/login")({
  beforeLoad: () => redirectIfSignedIn(),
  head: () => pageHead("Student sign in", "Sign in to take your assessments and see your results."),
  component: LoginPage,
});

function LoginPage() {
  return (
    <AuthLayout
      title="Student sign in"
      subtitle="Use the email and password you registered with."
      footer={
        <div className="grid gap-2">
          <p>
            New here?{" "}
            <Link to="/register" className="font-medium text-primary hover:underline">
              Create a student account
            </Link>
          </p>
          <p>
            Staff member?{" "}
            <Link to="/admin-login" className="font-medium text-primary hover:underline">
              Admin sign in
            </Link>
          </p>
        </div>
      }
    >
      <LoginForm role="student" demo={DEMO_STUDENT} />
    </AuthLayout>
  );
}
