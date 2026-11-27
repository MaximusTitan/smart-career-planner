"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChatWidget } from "./ChatWidget";
import { Loading } from "./Loading";
import { useAuth } from "@/lib/auth";

/** Pages anyone can open: sign in, sign up, the password pages, and read-only shared plans (/plan/<id>). */
function isPublic(path: string) {
  return ["/login", "/signup", "/forgot-password", "/reset-password"].includes(path) || path.startsWith("/plan/");
}

/**
 * Keeps the app behind login: signed-out visitors are sent to /login.
 * The API routes check the login again on the server, so this is not the only lock.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const { status, recovering } = useAuth();

  const open = isPublic(path);
  // The home page doubles as the public landing page for signed-out visitors.
  const needsLogin = !open && path !== "/" && status === "anon";

  useEffect(() => {
    if (needsLogin) router.replace("/login");
  }, [needsLogin, router]);

  // Someone who opened a reset email chooses their new password first.
  useEffect(() => {
    if (recovering && path !== "/reset-password") router.replace("/reset-password");
  }, [recovering, path, router]);

  if (open) return <>{children}</>;
  if (status === "loading" || needsLogin) return <Loading />;

  return (
    <>
      {children}
      {/* On the home screen the whole page is the conversation, so no second chat button. */}
      {status === "user" && path !== "/" && <ChatWidget />}
    </>
  );
}
