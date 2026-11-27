"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Field, FormError } from "@/components/AuthForm";
import { Loading } from "@/components/Loading";
import { Ollie } from "@/components/Ollie";
import { Button } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ageFrom, GRADES } from "@/lib/options";
import { useStore } from "@/lib/store";
import type { Account } from "@/lib/types";

const EMPTY: Account = { birthday: "", city: "", dream: "", about: "" };

const BUBBLES = ["bg-violet-200", "bg-sky-200", "bg-emerald-200", "bg-rose-200", "bg-fuchsia-200", "bg-cyan-200"];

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

  const age = ageFrom(details.birthday);
  const initial = name.trim().charAt(0).toUpperCase() || "🙂";

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Button variant="secondary" className="!py-2" onClick={goBack}>
        ← Back
      </Button>

      {/* An explorer pass that fills itself in as the student types */}
      <div className="animate-rise flex flex-col items-center gap-4 rounded-[2.5rem] border-4 border-white bg-gradient-to-br from-violet-600 via-fuchsia-600 to-sky-700 p-6 text-center text-white shadow-xl sm:flex-row sm:text-left">
        <span
          aria-hidden
          className="grid size-24 shrink-0 place-items-center rounded-full border-4 border-white bg-white text-5xl font-black text-violet-700 shadow-lg"
        >
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-black">👤 My Account</h1>
          <p className="text-xl font-extrabold break-words">Hi {name.trim() || "explorer"}! 👋</p>
          <p className="text-base font-bold break-all">{user?.email}</p>
          <p className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
            <span className="rounded-full bg-white px-3 py-0.5 text-sm font-extrabold text-violet-900">
              🎂 {age === undefined ? "Age: a mystery" : `${age} years old`}
            </span>
            <span className="rounded-full bg-white px-3 py-0.5 text-sm font-extrabold text-violet-900">
              🎒 {grade ? `Grade ${grade}` : "Grade: not picked"}
            </span>
          </p>
        </div>
        <span className="grid size-28 shrink-0 place-items-center rounded-full border-4 border-white bg-white/90">
          <Ollie size={92} />
        </span>
      </div>

      <form onSubmit={save} className="space-y-5">
        <Section emoji="🪪" title="About you">
          <Field
            label="My name"
            icon="😊"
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
            icon="🎂"
            type="date"
            value={details.birthday}
            min="1900-01-01"
            max={today}
            onChange={(e) => change({ birthday: e.target.value })}
          />
          <AgeCake age={age} />

          <fieldset>
            <legend className="mb-2 text-lg font-extrabold text-violet-900">My grade</legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-label={`Grade ${g}`}
                  aria-pressed={grade === g}
                  // Tapping the chosen grade again clears it.
                  onClick={() => {
                    setGrade(grade === g ? null : g);
                    setResult(null);
                  }}
                  className={`mx-auto grid size-14 place-items-center rounded-full border-4 text-xl font-black shadow-md transition hover:-translate-y-1 hover:rotate-6 focus-visible:outline-4 focus-visible:outline-sky-500 ${
                    grade === g
                      ? "scale-110 border-white bg-violet-600 text-white ring-4 ring-violet-300"
                      : `border-white text-violet-950 ${BUBBLES[g % BUBBLES.length]}`
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </fieldset>
        </Section>

        <Section emoji="🌟" title="Your dreams">
          <Field
            label="My city"
            icon="🏙️"
            value={details.city}
            maxLength={40}
            onChange={(e) => change({ city: e.target.value })}
          />
          <Field
            label="My dream job"
            icon="🚀"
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
              placeholder="What makes you happy? 🎨⚽🎵"
              className="w-full rounded-2xl border-2 border-violet-200 bg-white px-4 py-3 text-lg focus:border-violet-500 focus:outline-none"
            />
            <span aria-hidden className="block text-right text-sm font-bold text-slate-600">
              {details.about.length}/300
            </span>
          </label>
        </Section>

        <p className="rounded-3xl border-4 border-white bg-sky-100 p-4 text-base font-bold text-sky-950 shadow-sm">
          🦉 Ollie uses your age, city, dream job and About me to give you better ideas. To make him forget something,
          empty the box and save. He then starts a fresh chat. Your goal stays.
        </p>
        <p className="text-center text-base font-semibold text-slate-700">
          Please don&apos;t write your home address or phone number.
        </p>
        {result === "failed" && <FormError>Oh no, that didn&apos;t save. Please try again.</FormError>}
        <Button type="submit" disabled={result === "saving"} className="w-full !py-4 text-xl">
          {result === "saving" ? "Saving…" : "💾 Save my details"}
        </Button>
        {result === "saved" && (
          <p role="status" className="animate-rise text-center text-xl font-black text-emerald-800">
            🎉 Saved!
          </p>
        )}
        <Button type="button" variant="ghost" className="w-full" onClick={goBack}>
          ← Go back
        </Button>
      </form>
    </div>
  );
}

function Section({ emoji, title, children }: { emoji: string; title: string; children: ReactNode }) {
  return (
    <section className="rounded-[2.5rem] bg-gradient-to-br from-violet-500 via-fuchsia-500 to-sky-500 p-1.5 shadow-lg">
      <div className="space-y-4 rounded-[2.2rem] bg-white p-5">
        <h2 className="flex items-center gap-2 text-2xl font-black text-violet-950">
          <span aria-hidden className="grid size-12 place-items-center rounded-full bg-violet-100 text-2xl">
            {emoji}
          </span>
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}

/** The age, celebrated: a big number on a cake, with a candle for each year of a young student. */
function AgeCake({ age }: { age: number | undefined }) {
  return (
    <div
      role="status"
      className="flex items-center gap-4 rounded-3xl border-4 border-white bg-gradient-to-r from-rose-100 via-fuchsia-100 to-sky-100 p-4 shadow-sm"
    >
      <span aria-hidden className="animate-float text-5xl">
        🎂
      </span>
      {age === undefined ? (
        <p className="text-lg font-extrabold text-violet-900">Add your birthday and watch your cake light up!</p>
      ) : (
        <div className="min-w-0">
          {/* A new key replays the entrance when the age changes. */}
          <p key={age} className="animate-rise text-2xl font-black text-violet-950">
            You&apos;re <span className="text-4xl text-violet-600">{age}</span>! 🎉
          </p>
          {age <= 18 && (
            <p aria-hidden className="text-lg leading-tight break-all">
              {"🕯️".repeat(age)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
