import { redirect } from "@tanstack/react-router";
import { currentUser } from "./api";
import type { Role } from "./types";

/** Route guard for beforeLoad on browser-only (ssr: false) layouts. */
export function requireRole(role: Role) {
  const user = currentUser();
  if (!user) throw redirect({ to: role === "admin" ? "/admin-login" : "/login" });
  if (user.role !== role) throw redirect({ to: user.role === "admin" ? "/admin" : "/student" });
  return { user };
}
/** Sends signed-in visitors away from the sign-in screens. */
export function redirectIfSignedIn() {
  const user = currentUser();
  if (user) throw redirect({ to: user.role === "admin" ? "/admin" : "/student" });
}
