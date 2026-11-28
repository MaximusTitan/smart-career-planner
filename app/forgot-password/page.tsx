"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { AccountsOff, Field, FormError } from "@/components/AuthForm";
import { AuthCard, AuthScene, AuthSwitch } from "@/components/AuthScene";
import { Button } from "@/components/ui";
import { useAuth } from "@/lib/auth";

export default function ForgotPassword() {
  const { available, requestReset } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  // This page stays in memory after you leave it, so clear what was typed: the next person
  // at a shared computer must never find it.
  useLayoutEffect(
    () => () => {
      setEmail("");
      setError(null);
      setSent(false);
    },
    [],
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await requestReset(email.trim());
    setBusy(false);
    if (res.ok) setSent(true);
    else setError(res.error);
  }

  return (
    <AuthScene title="Forgot your password? 🔑" text="No worries! It happens to everyone.">
      {!available ? (
        <AccountsOff />
      ) : (
        <AuthCard>
          {sent ? (
            <div role="status" className="space-y-3 text-center">
              <p aria-hidden className="text-6xl">
                📬
              </p>
              <h2 className="text-2xl font-black text-violet-950">Check your email!</h2>
              <p className="text-lg font-semibold text-slate-700">
                If <b>{email}</b> has an account, we sent it a link. Open the link to choose a new password.
              </p>
              <Button variant="secondary" onClick={() => setSent(false)}>
                Try another email
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Field
                label="Email"
                icon="📧"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                hint="The email you signed up with."
                required
              />
              {error && <FormError>{error}</FormError>}
              <Button type="submit" disabled={busy} className="w-full !py-4 text-xl">
                {busy ? "Sending…" : "Email me a link ✉️"}
              </Button>
            </form>
          )}
        </AuthCard>
      )}

      <AuthSwitch>
        Remembered it?{" "}
        <Link href="/login" className="font-extrabold text-violet-700 underline">
          Sign in
        </Link>
      </AuthSwitch>
    </AuthScene>
  );
}
