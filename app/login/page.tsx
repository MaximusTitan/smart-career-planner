"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AccountsOff, Field, FormError } from "@/components/AuthForm";
import { AuthCard, AuthScene, AuthSwitch } from "@/components/AuthScene";
import { Button, Card } from "@/components/ui";
import { useAuth } from "@/lib/auth";

export default function Login() {
  const router = useRouter();
  const { available, status, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // This page stays in memory after you leave it, so clear what was typed: the next person
  // at a shared computer must never find it.
  useLayoutEffect(
    () => () => {
      setEmail("");
      setPassword("");
      setError(null);
    },
    [],
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await signIn(email.trim(), password);
    setBusy(false);
    if (res.ok) router.push("/");
    else setError(res.error);
  }

  return (
    <AuthScene title="Welcome back! 👋" text="Sign in to find what you could become.">
      {!available ? (
        <AccountsOff />
      ) : status === "user" ? (
        <Card className="space-y-3">
          <p className="text-xl font-bold">You&apos;re already signed in.</p>
          <Button onClick={() => router.push("/")}>Go to the app</Button>
        </Card>
      ) : (
        <AuthCard>
          <form onSubmit={submit} className="space-y-4">
            <Field
              label="Email"
              icon="📧"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <Field
              label="Password"
              icon="🔒"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <p className="text-right">
              <Link href="/forgot-password" className="text-base font-extrabold text-violet-700 underline">
                Forgot your password?
              </Link>
            </p>
            {error && <FormError>{error}</FormError>}
            <Button type="submit" disabled={busy} className="w-full !py-4 text-xl">
              {busy ? "Signing in…" : "Sign in 🚀"}
            </Button>
          </form>
        </AuthCard>
      )}

      <AuthSwitch>
        New here?{" "}
        <Link href="/signup" className="font-extrabold text-violet-700 underline">
          Sign up
        </Link>
      </AuthSwitch>
    </AuthScene>
  );
}
