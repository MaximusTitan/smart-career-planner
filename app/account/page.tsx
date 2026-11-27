"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, FormError } from "@/components/AuthForm";
import { Loading } from "@/components/Loading";
import { Ollie } from "@/components/Ollie";
import { Button, Card } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { GRADES } from "@/lib/options";
import { useStore } from "@/lib/store";
import type { Account } from "@/lib/types";

const EMPTY: Account = { birthday: "", city: "", dream: "", about: "" };

export default function MyAccount() {
  const { ready } = useStore();
  return ready ? <AccountForm /> : <Loading />;
}

// Mounts once saved progress has loaded, so the boxes start with what was saved.
function AccountForm() {
  const router = useRouter();
  const { user } = useAuth();
  const { profile, account, saveAccount } = useStore();
  const [name, setName] = useState(profile.name);
  const [grade, setGrade] = useState(profile.grade);
  const [details, setDetails] = useState<Account>(account ?? EMPTY);
  const [result, setResult] = useState<"saving" | "saved" | "failed" | null>(null);
  // Today in the viewer's own time zone, as YYYY-MM-DD, so a birthday can't be in the future.
  const [today] = useState(() => new Date().toLocaleDateString("en-CA"));

  const change = (patch: Partial<Account>) => {
    setDetails((d) => ({ ...d, ...patch }));
    setResult(null);
  };

  // Back to where they came from, or home if this page was opened directly.
  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setResult("saving");
    setResult((await saveAccount(name.trim(), grade, details)) ? "saved" : "failed");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Button variant="secondary" className="!py-2" onClick={goBack}>
        ← Back
      </Button>
      <div className="flex items-center gap-4">
        <Ollie size={96} />
        <div>
          <h1 className="text-3xl font-black text-violet-950">👤 My Account</h1>
          <p className="text-lg font-semibold text-slate-600">{user?.email}</p>
        </div>
      </div>

      <Card>
        <form onSubmit={save} className="space-y-4">
          <Field
            label="My name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setResult(null);
            }}
            maxLength={20}
            autoComplete="off"
            hint="A first name or nickname is perfect."
          />
          <Field
            label="My date of birth"
            type="date"
            value={details.birthday}
            min="1900-01-01"
            max={today}
            onChange={(e) => change({ birthday: e.target.value })}
          />
          <label className="block space-y-1">
            <span className="block text-lg font-extrabold text-violet-900">My grade</span>
            <select
              value={grade ?? ""}
              onChange={(e) => {
                setGrade(e.target.value ? Number(e.target.value) : null);
                setResult(null);
              }}
              className="w-full rounded-2xl border-2 border-violet-200 bg-white px-4 py-3 text-xl font-bold focus:border-violet-500 focus:outline-none"
            >
              <option value="">Pick your grade</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>
          </label>
          <Field
            label="My city"
            value={details.city}
            maxLength={40}
            onChange={(e) => change({ city: e.target.value })}
          />
          <Field
            label="My dream job"
            value={details.dream}
            maxLength={60}
            onChange={(e) => change({ dream: e.target.value })}
          />
          <label className="block space-y-1">
            <span className="block text-lg font-extrabold text-violet-900">About me</span>
            <textarea
              value={details.about}
              onChange={(e) => change({ about: e.target.value })}
              maxLength={300}
              rows={4}
              placeholder="What makes you happy?"
              className="w-full rounded-2xl border-2 border-violet-200 px-4 py-3 text-lg focus:border-violet-500 focus:outline-none"
            />
          </label>

          <p className="rounded-2xl bg-violet-50 p-3 text-base font-semibold text-violet-900">
            🦉 Ollie uses your age, city, dream job and About me to give you better ideas. To make him forget something,
            empty the box and save.
          </p>
          <p className="text-base font-semibold text-slate-600">
            Please don&apos;t write your home address or phone number.
          </p>
          {result === "failed" && <FormError>Oh no, that didn&apos;t save. Please try again.</FormError>}
          <Button type="submit" disabled={result === "saving"} className="w-full">
            {result === "saving" ? "Saving…" : "💾 Save my details"}
          </Button>
          {result === "saved" && (
            <p role="status" className="animate-rise text-center text-xl font-black text-emerald-800">
              ✅ Saved!
            </p>
          )}
          <Button type="button" variant="ghost" className="w-full" onClick={goBack}>
            ← Go back
          </Button>
        </form>
      </Card>
    </div>
  );
}
