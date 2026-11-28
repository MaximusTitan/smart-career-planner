"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AccountsOff, Field, FormError } from "@/components/AuthForm";
import { AuthCard, AuthScene, AuthSwitch } from "@/components/AuthScene";
import { Loading } from "@/components/Loading";
import { Button, ButtonLink } from "@/components/ui";
import { useAuth } from "@/lib/auth";

/** Where the link in a "reset your password" email lands. */
export default function ResetPassword() {
  const router = useRouter();
  const { available, status, recovering, updatePassword } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  // This page stays in memory after you leave it, so clear what was typed: the next person
  // at a shared computer must never find it.
  useLayoutEffect(
    () => () => {
      setPassword("");
      setError(null);
      setSaved(false);
    },
    [],
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Your password needs at least 8 characters.");
    setBusy(true);
    const res = await updatePassword(password);
    setBusy(false);
    if (res.ok) setSaved(true);
    else setError(res.error);
  }

  return (
    <AuthScene title="A fresh password ✨" text="Pick one you can remember and keep it secret.">
      {!available ? (
        <AccountsOff />
      ) : status === "loading" ? (
        <Loading />
      ) : (
        <AuthCard>
          {saved ? (
            <div role="status" className="space-y-3 text-center">
              <p aria-hidden className="text-6xl">
                🎉
              </p>
              <h2 className="text-2xl font-black text-violet-950">Your new password is saved!</h2>
              <Button onClick={() => router.push("/")}>Go to the app</Button>
            </div>
          ) : recovering ? (
            <form onSubmit={submit} className="space-y-4">
              <Field
                label="New password"
                icon="🔒"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                hint="At least 8 characters."
                required
              />
              {error && <FormError>{error}</FormError>}
              <Button type="submit" disabled={busy} className="w-full !py-4 text-xl">
                {busy ? "Saving…" : "Save my new password 💾"}
              </Button>
            </form>
          ) : (
            // Only the emailed link may change a password, so nobody can do it on an unattended screen.
            <div className="space-y-3 text-center">
              <p className="text-lg font-bold text-slate-700">
                To choose a new password, open the newest link we emailed you. Links stop working after a while.
              </p>
              <ButtonLink href="/forgot-password">Email me a new link</ButtonLink>
            </div>
          )}
        </AuthCard>
      )}

      <AuthSwitch>
        <Link href="/login" className="font-extrabold text-violet-700 underline">
          Back to sign in
        </Link>
      </AuthSwitch>
    </AuthScene>
  );
}
