import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";

import { AuthLayout } from "@/components/app/auth-layout";
import { LoginForm } from "@/components/app/login-form";
import { DEMO_ADMIN } from "@/lib/api/seed";
import { redirectIfSignedIn } from "@/lib/auth";
import { pageHead } from "@/lib/brand";

export const Route = createFileRoute("/admin-login")({
  beforeLoad: () => redirectIfSignedIn(),
  head: () => pageHead("Admin sign in", "Sign in to manage assessments, students and results."),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  useEffect(() => {
    document.documentElement.classList.add("theme-admin");
    return () => document.documentElement.classList.remove("theme-admin");
  }, []);
  return (
    <AuthLayout
      title="Admin sign in"
      subtitle="For examination cell staff only."
      footer={
        <p>
          Are you a student?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Student sign in
          </Link>
        </p>
      }
    >
      <LoginForm role="admin" demo={DEMO_ADMIN} />
    </AuthLayout>
  );
}
