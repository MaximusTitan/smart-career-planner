"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StandingOllie } from "@/components/guide/Owl";
import { ButtonLink } from "@/components/ui";

const DREAMS = [
  { emoji: "🧑‍🚀", name: "an Astronaut" },
  { emoji: "🧑‍🍳", name: "a Chef" },
  { emoji: "🧑‍⚕️", name: "a Doctor" },
  { emoji: "🎮", name: "a Game Maker" },
  { emoji: "🧑‍✈️", name: "a Pilot" },
  { emoji: "🧑‍🎨", name: "an Artist" },
  { emoji: "🧑‍🔬", name: "a Scientist" },
  { emoji: "⚽", name: "a Footballer" },
];

/** Jobs floating around Ollie. */
const ORBIT = [
  { emoji: "🚀", at: "left-0 top-6", colour: "bg-violet-200" },
  { emoji: "🎨", at: "right-0 top-16", colour: "bg-sky-200" },
  { emoji: "⚽", at: "left-2 bottom-16", colour: "bg-emerald-200" },
  { emoji: "🩺", at: "right-2 bottom-6", colour: "bg-rose-200" },
  { emoji: "🎵", at: "left-1/2 -bottom-4 -translate-x-1/2", colour: "bg-fuchsia-200" },
];

const SAMPLE_JOBS = [
  {
    emoji: "🎮",
    title: "Game Maker",
    fit: "Great fit",
    why: "You love games and making things, so you might like designing your own games.",
    colour: "from-violet-600 via-fuchsia-600 to-rose-600",
  },
  {
    emoji: "📱",
    title: "App Developer",
    fit: "Great fit",
    why: "You love computers and new ideas, so you might enjoy building apps that others can use.",
    colour: "from-sky-700 via-cyan-700 to-emerald-700",
  },
  {
    emoji: "🤖",
    title: "Robot Engineer",
    fit: "Great fit",
    why: "You love building things and science, so you might like creating robots from your own ideas.",
    colour: "from-fuchsia-700 via-purple-700 to-sky-700",
  },
];

const STEPS = [
  {
    emoji: "💭",
    title: "Say your dream",
    text: "Tell Ollie what you want to become, or say you don't know yet.",
    colour: "bg-violet-200",
  },
  {
    emoji: "🦉",
    title: "Chat and discover",
    text: "Ollie asks easy questions and reveals jobs you might love, a few at a time.",
    colour: "bg-sky-200",
  },
  {
    emoji: "👀",
    title: "See each job",
    text: "Picture a day in the job, the skills and tools, and the tricky parts.",
    colour: "bg-emerald-200",
  },
  {
    emoji: "🎯",
    title: "Pick your goal",
    text: "Get a map of small missions, with Ollie helping you finish each one.",
    colour: "bg-fuchsia-200",
  },
];

const FEATURES = [
  {
    emoji: "💬",
    title: "Ask Ollie anything",
    text: "A friendly chat buddy answers questions about jobs, school and skills.",
    colour: "from-violet-100 to-violet-200",
  },
  {
    emoji: "⚖️",
    title: "Compare two jobs",
    text: "See pay, demand and what to study side by side, then choose.",
    colour: "from-sky-100 to-sky-200",
  },
  {
    emoji: "📅",
    title: "A day in the life",
    text: "Find out what people in each job actually do, in plain words.",
    colour: "from-emerald-100 to-emerald-200",
  },
  {
    emoji: "🖨️",
    title: "Share your plan",
    text: "Print it or send a link so your family can cheer you on.",
    colour: "from-fuchsia-100 to-fuchsia-200",
  },
  {
    emoji: "⚡",
    title: "Save your favourites",
    text: "Keep the jobs you like in one place and come back any time.",
    colour: "from-rose-100 to-rose-200",
  },
  {
    emoji: "🎓",
    title: "Made for Grades 1 to 12",
    text: "Simple words and ideas that grow with you.",
    colour: "from-cyan-100 to-cyan-200",
  },
];

/** One dream after another, to get a visitor imagining. */
function DreamSpinner() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % DREAMS.length), 2000);
    return () => clearInterval(timer);
  }, []);

  const dream = DREAMS[index];

  return (
    <p className="inline-flex flex-col items-center justify-center gap-x-2 rounded-[2rem] border-4 border-white bg-violet-950 px-5 py-2 text-xl font-black text-white shadow-lg sm:flex-row sm:text-2xl">
      Could you be
      {/* A new key replays the entrance for each dream. */}
      <span key={dream.name} className="animate-rise inline-flex items-center gap-2 text-cyan-200">
        <span aria-hidden>{dream.emoji}</span>
        {dream.name}?
      </span>
    </p>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="mx-auto w-fit rounded-full border-4 border-violet-200 bg-white px-6 py-2 text-center text-2xl font-black text-violet-950 shadow-md sm:text-3xl">
      {children}
    </h2>
  );
}

export function Landing() {
  return (
    <>
      {/* The same colourful sky as the sign-in pages */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-violet-200 via-pink-50 to-sky-200"
      >
        <span className="animate-float absolute -top-24 -left-24 size-96 rounded-full bg-fuchsia-300 opacity-50 blur-3xl" />
        <span className="animate-float absolute top-1/3 -right-24 size-[28rem] rounded-full bg-cyan-300 opacity-50 blur-3xl [animation-delay:-2.5s]" />
        <span className="animate-float absolute -bottom-24 left-1/4 size-96 rounded-full bg-emerald-200 opacity-60 blur-3xl [animation-delay:-4s]" />
      </div>

      <div className="space-y-16 pb-8">
        {/* Hero */}
        <section className="grid items-center gap-10 py-4 text-center md:grid-cols-[1.2fr_1fr] md:text-left">
          <div className="space-y-6">
            <p className="inline-block rounded-full border-4 border-white bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-1 text-base font-extrabold text-white shadow-md">
              ✨ For students in Grades 1 to 12
            </p>
            <h1 className="text-5xl leading-tight font-black text-violet-950 sm:text-7xl">
              Find what you{" "}
              <span className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-sky-600 bg-clip-text text-transparent">
                could become
              </span>
            </h1>
            <div>
              <DreamSpinner />
            </div>
            <p className="mx-auto max-w-xl text-xl font-bold text-slate-700 md:mx-0">
              Chat with Ollie the owl, see what different jobs are really like, then pick a goal and take the first
              steps to get there.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <ButtonLink href="/signup" className="!px-9 !py-4 text-xl">
                Start exploring 🚀
              </ButtonLink>
              <ButtonLink href="/login" variant="secondary" className="!px-8 !py-4 text-xl">
                I have an account
              </ButtonLink>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <p className="animate-rise relative z-10 mx-auto mb-8 w-fit rounded-[2rem] rounded-b-md border-4 border-violet-200 bg-white px-5 py-2 text-lg font-black text-violet-900 shadow-lg">
              Hoo-hoo! What&apos;s your dream? 🤹
            </p>
            <div className="relative grid place-items-center py-2">
              {/* spotlight behind Ollie */}
              <span
                aria-hidden
                className="absolute size-64 rounded-full border-8 border-white bg-gradient-to-br from-violet-300 via-fuchsia-200 to-sky-300 shadow-2xl sm:size-72"
              />
              <StandingOllie mood="idle" className="relative h-72 w-auto sm:h-80" />
              {ORBIT.map((o, i) => (
                <span key={o.emoji} aria-hidden className={`absolute ${o.at}`}>
                  <span
                    className={`animate-float grid size-14 place-items-center rounded-full border-4 border-white text-2xl shadow-lg sm:size-16 sm:text-3xl ${o.colour}`}
                    style={{ animationDelay: `${i * -0.9}s` }}
                  >
                    {o.emoji}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Sample matches */}
        <section className="space-y-5">
          <div className="space-y-3 text-center">
            <SectionTitle>Jobs that fit you 🎉</SectionTitle>
            <p className="text-lg font-bold text-slate-700">
              A taste of what Ollie finds. Yours will be all about you.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {SAMPLE_JOBS.map((j) => (
              <div
                key={j.title}
                className={`flex flex-col items-center gap-3 rounded-[2.5rem] border-4 border-white bg-gradient-to-br p-6 text-center text-white shadow-xl transition duration-300 odd:hover:-rotate-2 even:hover:rotate-2 hover:-translate-y-2 ${j.colour}`}
              >
                <span
                  aria-hidden
                  className="grid size-24 place-items-center rounded-full bg-white text-5xl shadow-inner"
                >
                  {j.emoji}
                </span>
                <h3 className="text-2xl font-black">{j.title}</h3>
                <span className="rounded-full bg-white px-4 py-0.5 text-sm font-extrabold text-emerald-800">
                  ⭐ {j.fit}
                </span>
                <p className="text-base font-bold">{j.why}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="space-y-8">
          <SectionTitle>How it works 🗺️</SectionTitle>
          <ol className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className="relative flex flex-col items-center gap-2 rounded-[2rem] border-4 border-white bg-white/90 p-5 pt-8 text-center shadow-lg transition hover:-translate-y-2"
              >
                <span className="absolute -top-5 grid size-11 place-items-center rounded-full border-4 border-white bg-violet-950 text-lg font-black text-white shadow-md">
                  {i + 1}
                </span>
                <span aria-hidden className={`grid size-20 place-items-center rounded-full text-4xl ${s.colour}`}>
                  {s.emoji}
                </span>
                <h3 className="text-xl font-black text-violet-900">{s.title}</h3>
                <p className="text-base font-semibold text-slate-700">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section className="space-y-6">
          <SectionTitle>Everything you need to explore 🎒</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className={`group flex items-center gap-4 rounded-[2rem] border-4 border-white bg-gradient-to-br p-5 shadow-md transition hover:scale-105 ${f.colour}`}
              >
                <span
                  aria-hidden
                  className="grid size-16 shrink-0 place-items-center rounded-full bg-white text-3xl shadow-sm transition duration-300 group-hover:rotate-12"
                >
                  {f.emoji}
                </span>
                <div>
                  <h3 className="text-lg font-black text-violet-950">{f.title}</h3>
                  <p className="text-base font-semibold text-slate-700">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Final call to action */}
        <section className="flex flex-col items-center gap-4 rounded-[2.5rem] border-4 border-white bg-gradient-to-br from-violet-600 via-fuchsia-600 to-sky-700 px-6 py-10 text-center text-white shadow-2xl sm:px-12">
          <span className="grid size-36 place-items-center rounded-full border-4 border-white bg-white/90">
            <StandingOllie mood="idle" className="h-28 w-auto" />
          </span>
          <h2 className="text-3xl font-black sm:text-4xl">Ready to meet your future self?</h2>
          <p className="text-xl font-bold">Create an account and start in a minute.</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <ButtonLink href="/signup" className="!px-9 !py-4 text-xl">
              Sign up and start 🎉
            </ButtonLink>
            <Link href="/login" className="rounded-full px-6 py-3 text-lg font-extrabold underline hover:bg-white/10">
              Sign in
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
