"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Roadmap } from "@/components/Roadmap";
import { Button } from "@/components/ui";
import type { GuidePreview } from "@/lib/guide";
import { GRADES } from "@/lib/options";
import type { Career, ChatTurn } from "@/lib/types";
import { CareerShowcase } from "./CareerShowcase";
import { Confetti } from "./Confetti";
import type { Trick } from "./tricks";
import { MagicText } from "./MagicText";
import { ModeBar } from "./ModeBar";
import { hoot } from "./hoot";
import { StandingOllie, type Mood } from "./Owl";

const SPOKEN_STATUS: Record<Mood, string> = {
  idle: "Ollie is waiting",
  listening: "Ollie is listening",
  thinking: "Ollie is thinking",
  speaking: "Ollie is talking",
};

const STATUS_LABEL: Record<Mood, string> = {
  idle: "😊 Ready",
  listening: "👂 Listening…",
  thinking: "💭 Thinking…",
  speaking: "🗣️ Talking…",
};

// The soft light around Ollie changes colour with what he is doing.
const GLOW: Record<Mood, string> = {
  idle: "bg-violet-300/40",
  listening: "bg-emerald-300/50",
  thinking: "bg-sky-300/50",
  speaking: "bg-violet-400/50",
};

// Jobs floating down each side. Tapping one asks Ollie about it.
const SIDE_JOBS = [
  { emoji: "🚀", title: "Astronaut", at: "left-[4%] top-[12%]", away: "-translate-x-[40vw]" },
  { emoji: "🎨", title: "Artist", at: "left-[13%] top-[28%]", away: "-translate-x-[40vw]" },
  { emoji: "🩺", title: "Doctor", at: "left-[5%] top-[46%]", away: "-translate-x-[40vw]" },
  { emoji: "🎸", title: "Musician", at: "left-[14%] top-[63%]", away: "-translate-x-[40vw]" },
  { emoji: "🔬", title: "Scientist", at: "left-[5%] top-[80%]", away: "-translate-x-[40vw]" },
  { emoji: "✈️", title: "Pilot", at: "right-[4%] top-[15%]", away: "translate-x-[40vw]" },
  { emoji: "🍳", title: "Chef", at: "right-[13%] top-[31%]", away: "translate-x-[40vw]" },
  { emoji: "⚽", title: "Footballer", at: "right-[5%] top-[48%]", away: "translate-x-[40vw]" },
  { emoji: "💻", title: "App Developer", at: "right-[14%] top-[65%]", away: "translate-x-[40vw]" },
  { emoji: "🐾", title: "Veterinarian", at: "right-[5%] top-[81%]", away: "translate-x-[40vw]" },
];

// Places Ollie flies between, as [across %, down %]. At first he roams the middle.
const MIDDLE = [
  [50, 50],
  [38, 42],
  [62, 45],
  [42, 57],
  [59, 56],
];
const FLY_EVERY = 7500;

const SPARKLES = ["left-[24%] top-[10%]", "right-[25%] top-[12%]", "left-[27%] top-[86%]", "right-[28%] top-[84%]"];

/**
 * The talking screen. Ollie flies about the middle with jobs floating down the sides. Once the
 * student tells him something, he moves to one side and writes and shows his answer like magic.
 */
export function OllieStage({
  mood,
  showing,
  turn,
  turnNumber,
  greeting,
  hint,
  building,
  locked,
  goal,
  done,
  askGrade,
  onTap,
  onType,
  onSwitch,
  onInterrupt,
  onSay,
  onGoal,
  onRetry,
  trick,
  onTrick,
  game,
}: {
  /** The career game, when the latest reply started one. */
  game: ReactNode;
  mood: Mood;
  /** True once the student has told Ollie something. */
  showing: boolean;
  /** The latest exchange. */
  turn?: ChatTurn;
  turnNumber: number;
  greeting: string;
  /** Shown only when the student needs to do something, such as tap to allow sound. */
  hint: string | null;
  /** The career whose roadmap is being drawn. */
  building: string | null;
  locked: boolean;
  goal?: Career;
  done: string[];
  askGrade: ((grade: number) => void) | null;
  onTap: () => void;
  onType: () => void;
  onSwitch: () => void;
  /** Stops Ollie so the student can talk. */
  onInterrupt: () => void;
  /** Something picked on screen, handled like something said. */
  onSay: (text: string) => void;
  onGoal: (career: Partial<GuidePreview>) => void;
  /** Draws a roadmap again after it failed or was interrupted. */
  onRetry: () => void;
  /** The latest bit of fun Ollie was asked to do. */
  trick: Trick | null;
  onTrick: () => void;
}) {
  // Ollie flies somewhere new every few seconds, and swaps sides with each new answer.
  const [hop, setHop] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setHop((h) => h + 1), FLY_EVERY);
    return () => clearInterval(timer);
  }, []);
  // While showing things he keeps one place on the left, so the screen stays tidy.
  const [x, y] = showing ? [12, 50] : MIDDLE[hop % MIDDLE.length];
  // While the place he last landed differs from where he should be, he is flying.
  const place = `${x}-${y}`;
  const [landed, setLanded] = useState("50-50");
  const flying = place !== landed;
  // It calls softly when it moves aside or crosses over, but never while it is listening.
  const quietNow = useRef(false);
  useEffect(() => {
    quietNow.current = mood === "listening" || mood === "speaking";
  }, [mood]);
  useEffect(() => {
    if (showing && !quietNow.current) hoot();
  }, [showing]);
  const board = useRef<HTMLDivElement>(null);
  const interrupt = useRef(onInterrupt);
  useEffect(() => {
    interrupt.current = onInterrupt;
  });
  useEffect(() => {
    if (mood !== "speaking") return;
    const onSpace = (e: KeyboardEvent) => {
      if (e.key !== " " || (e.target as HTMLElement).closest("button, a, input, textarea, select")) return;
      e.preventDefault();
      interrupt.current();
    };
    window.addEventListener("keydown", onSpace);
    return () => window.removeEventListener("keydown", onSpace);
  }, [mood]);
  const map = useRef<HTMLElement>(null);
  const reply = turn?.bot;
  const plan = turn?.plan;

  useEffect(() => {
    board.current?.scrollTo({ top: 0 });
  }, [turnNumber]);
  useEffect(() => {
    if (plan) map.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [plan]);

  return (
    // Covers the whole window, header included. Tapping the background is the same as tapping Ollie.
    <div
      onClick={onTap}
      className="fixed inset-0 z-40 cursor-pointer overflow-hidden bg-gradient-to-b from-violet-100 via-white to-sky-100"
    >
      {SPARKLES.map((at, i) => (
        <span
          key={at}
          aria-hidden
          className={`absolute animate-pulse text-3xl ${at}`}
          style={{ animationDelay: `${i * 0.6}s` }}
        >
          ✨
        </span>
      ))}

      {/* The side jobs fly off when Ollie needs the room. */}
      {SIDE_JOBS.map((job, i) => (
        <div
          key={job.title}
          className={`absolute hidden transition duration-1000 lg:block ${job.at} ${showing ? `invisible opacity-0 ${job.away}` : ""}`}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSay(`${job.emoji} Tell me about being a ${job.title}`);
            }}
            aria-label={`Ask Ollie about being a ${job.title}`}
            className="group animate-float flex flex-col items-center gap-1 focus-visible:outline-none"
            style={{ animationDelay: `${i * -0.7}s` }}
          >
            <span className="grid size-20 place-items-center rounded-full border-4 border-white bg-white/80 text-4xl shadow-lg transition group-hover:scale-125 group-hover:border-violet-400 group-focus-visible:border-sky-400">
              {job.emoji}
            </span>
            <span className="rounded-full bg-violet-600 px-3 py-0.5 text-sm font-extrabold text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
              {job.title}
            </span>
          </button>
        </div>
      ))}

      {/* One tidy bar: how to chat in the middle, version on the right */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 top-0 z-30 flex cursor-auto items-center justify-between gap-2 px-3 py-3"
      >
        <span className="hidden w-48 text-lg font-black text-violet-900 sm:block">🦉 Ollie</span>
        <ModeBar mode="talk" onChange={onType} />
        <div className="flex w-auto justify-end sm:w-48">
          <button
            onClick={onSwitch}
            className="flex items-center gap-2 rounded-full border-2 border-violet-200 bg-white px-4 py-2 text-base font-extrabold text-violet-800 shadow-sm hover:bg-violet-100 focus-visible:outline-4 focus-visible:outline-sky-400"
          >
            <span aria-hidden>⇄</span>
            <span className="hidden sm:inline">Switch version</span>
            <span className="sr-only sm:hidden">Switch version</span>
          </button>
        </div>
      </div>

      {/* Ollie: big around the middle, or off to one side (the top on phones) while he shows things. */}
      <div
        style={{ "--x": `${x}%`, "--y": `${y}%` } as CSSProperties}
        className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-all duration-[1400ms] ease-in-out ${
          showing
            ? "top-28 left-14 w-20 lg:top-[var(--y)] lg:left-[var(--x)] lg:w-[min(20vw,16rem)]"
            : "top-[var(--y)] left-[var(--x)] w-[min(78vw,44dvh)]"
        }`}
      >
        <div
          key={place}
          className={`relative grid place-items-center ${flying ? "ollie-fly" : ""}`}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setLanded(place);
          }}
        >
          <span
            aria-hidden
            className={`absolute aspect-square w-full animate-pulse rounded-full blur-3xl transition-colors duration-700 ${GLOW[mood]}`}
          />
          {mood === "listening" &&
            [0, 0.45, 0.9].map((delay) => (
              <span
                key={delay}
                aria-hidden
                className="ollie-ring absolute aspect-square w-full rounded-full"
                style={{ animationDelay: `${delay}s` }}
              />
            ))}
          {mood === "thinking" && (
            <span aria-hidden className="absolute aspect-square w-[115%] animate-spin text-4xl [animation-duration:4s]">
              <span className="absolute top-0 left-1/2">💭</span>
              <span className="absolute bottom-[12%] left-0">✨</span>
              <span className="absolute right-0 bottom-[12%]">💡</span>
            </span>
          )}
          {flying && (
            <span aria-hidden className="absolute -right-6 bottom-6 animate-ping text-4xl">
              ✨
            </span>
          )}
          {/* Ollie dresses up for the job he is showing */}
          {showing && (plan?.emoji ?? reply?.preview?.emoji) && (
            <span
              key={plan?.emoji ?? reply?.preview?.emoji}
              aria-hidden
              className="animate-rise pointer-events-none absolute -top-5 right-0 z-10 lg:-top-8"
            >
              <span className="animate-float block text-3xl drop-shadow-lg lg:text-7xl">
                {plan?.emoji ?? reply?.preview?.emoji}
              </span>
            </span>
          )}
          <button
            aria-label="Ollie the owl"
            onClick={() => {
              hoot();
              onTrick();
            }}
            className="relative w-full rounded-[3rem] focus-visible:outline-4"
          >
            <span key={trick?.count ?? 0} className={`block ${trick ? `ollie-${trick.name}` : ""}`}>
              <StandingOllie mood={mood} flying={flying} className="h-auto w-full" />
            </span>
          </button>
        </div>

        {showing && (
          <p
            aria-hidden
            className="mx-auto hidden w-fit rounded-full bg-white px-4 py-1 text-base font-extrabold text-violet-800 shadow-sm lg:block"
          >
            {STATUS_LABEL[mood]}
          </p>
        )}

        {/* Sound waves while Ollie talks */}
        <div aria-hidden className={`items-end justify-center gap-2 ${showing ? "hidden h-12 lg:flex" : "flex h-12"}`}>
          {mood === "speaking" &&
            [0, 0.15, 0.3, 0.05, 0.25, 0.1, 0.2].map((delay, i) => (
              <span
                key={i}
                className="ollie-bar w-2.5 rounded-full bg-violet-500"
                style={{ animationDelay: `${delay}s` }}
              />
            ))}
        </div>
      </div>

      {/* A shower of confetti when a new roadmap arrives */}
      {plan && <Confetti key={`${turnNumber}-${plan.title}`} />}

      {/* The magic board: Ollie's words and whatever he has to show. */}
      {showing && (
        <div
          ref={board}
          className="absolute inset-x-0 top-40 bottom-14 overflow-y-auto px-4 lg:top-20 lg:right-6 lg:left-[24%]"
        >
          <div
            key={turnNumber}
            onClick={(e) => e.stopPropagation()}
            className="mx-auto flex min-h-full max-w-3xl cursor-auto flex-col justify-center gap-5 py-4 text-center"
          >
            {!reply?.say && locked && !building && (
              <p className="animate-pulse text-4xl font-black text-violet-700">✨ Let me think… ✨</p>
            )}
            {reply?.say && (
              <div className="rounded-3xl bg-white/90 p-5 shadow-md">
                <MagicText text={reply.say} className="text-xl font-black text-violet-950 sm:text-2xl" />
              </div>
            )}

            {(reply?.steps?.length ?? 0) > 0 && (
              <ol className="space-y-3 text-left">
                {reply!.steps!.map((step, i) => (
                  <li
                    key={i}
                    className="animate-rise flex gap-3 rounded-3xl bg-white p-4 shadow-lg"
                    style={{ animationDelay: `${i * 0.4}s` }}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-orange-500 font-black text-white">
                      {i + 1}
                    </span>
                    <span className="text-xl font-bold text-violet-950">{step}</span>
                  </li>
                ))}
              </ol>
            )}

            {(reply?.options?.length ?? 0) > 0 && (
              <ul className="grid gap-4 sm:grid-cols-3">
                {reply!.options!.map((o, i) => (
                  <li key={i} className="animate-rise" style={{ animationDelay: `${i * 0.35}s` }}>
                    <button
                      disabled={locked || !o?.title}
                      onClick={() => onSay(`${o.emoji} Show me ${o.title}`)}
                      className="flex h-full w-full flex-col items-center gap-2 rounded-[2rem] border-4 border-white bg-white/90 p-5 shadow-xl transition hover:-translate-y-2 hover:border-violet-400 focus-visible:outline-4 focus-visible:outline-sky-400"
                    >
                      <span aria-hidden className="animate-float text-6xl" style={{ animationDelay: `${i * -1.2}s` }}>
                        {o?.emoji}
                      </span>
                      <span className="text-xl font-black text-violet-900">{o?.title}</span>
                      <span className="text-base font-semibold text-slate-600">{o?.hook}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {reply?.preview?.title && !plan && (
              <div className="text-left">
                <CareerShowcase
                  career={reply.preview}
                  disabled={locked}
                  onReply={onSay}
                  onGoal={onGoal}
                  goal={goal}
                  done={done}
                  building={building === reply.preview.title}
                />
              </div>
            )}

            {building && (
              <p role="status" className="animate-pulse text-2xl font-black text-violet-700">
                🪄 Drawing your road to {building}…
              </p>
            )}

            {!plan &&
              !building &&
              !locked &&
              !askGrade &&
              (reply?.roadmap || (reply?.setGoal && goal?.title !== reply.setGoal)) && (
                <div>
                  <Button variant="secondary" onClick={onRetry}>
                    🗺️ Show my roadmap
                  </Button>
                </div>
              )}

            {plan && (
              <section ref={map} aria-label={`Roadmap to ${plan.title}`} className="animate-rise space-y-4 text-left">
                <h2 className="text-center text-3xl font-black text-violet-950">
                  🗺️ {plan.emoji} {plan.title}
                </h2>
                <Roadmap stages={plan.roadmap} done={done} highlightFirst />
                <div className="text-center">
                  {goal?.title === plan.title ? (
                    <p className="text-xl font-black text-emerald-800">🎯 This is your goal</p>
                  ) : (
                    <Button variant="success" disabled={locked} onClick={() => onGoal(plan)}>
                      🎯 Make this my goal
                    </Button>
                  )}
                </div>
              </section>
            )}

            {/* What to answer next, always together at the end */}
            {game}

            {reply?.question && !askGrade && !reply.game && (
              <div className="space-y-4 rounded-3xl border-4 border-violet-300 bg-white p-5 shadow-md">
                <MagicText text={reply.question} className="text-xl font-black text-violet-800 sm:text-2xl" />
                {!locked && (reply.choices?.length ?? 0) > 0 && (
                  <div className="flex flex-wrap justify-center gap-3">
                    {reply.choices!.map((c, i) => (
                      <button
                        key={c}
                        onClick={() => onSay(c)}
                        className="animate-rise rounded-full border-2 border-violet-300 bg-violet-50 px-5 py-2 text-lg font-bold text-violet-800 transition hover:bg-violet-600 hover:text-white focus-visible:outline-4 focus-visible:outline-sky-400"
                        style={{ animationDelay: `${0.4 + i * 0.15}s` }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {askGrade && (
              <div role="group" aria-label="Which grade are you in?" className="animate-rise space-y-3">
                <MagicText text="Which grade are you in?" className="text-2xl font-black text-violet-700" />
                <div className="flex flex-wrap justify-center gap-2">
                  {GRADES.map((g) => (
                    <button
                      key={g}
                      aria-label={`Grade ${g}`}
                      onClick={() => askGrade(g)}
                      className="size-12 rounded-full border-2 border-violet-300 bg-white text-xl font-black text-violet-800 shadow-sm hover:bg-violet-600 hover:text-white"
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Space bar or this button cuts in, whatever the microphone can hear */}
      {mood === "speaking" && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onInterrupt();
          }}
          className="animate-rise absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full bg-rose-600 px-7 py-3 text-xl font-black whitespace-nowrap text-white shadow-xl hover:bg-rose-500 focus-visible:outline-4 focus-visible:outline-sky-400"
        >
          ✋ Stop, my turn
        </button>
      )}

      <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xl font-black text-violet-800">
        {mood === "speaking" ? null : hint}
      </p>

      <p role="status" className="sr-only">
        {SPOKEN_STATUS[mood]}
      </p>
      {!showing && (
        <p aria-live="polite" className="sr-only">
          {greeting}
        </p>
      )}
    </div>
  );
}
