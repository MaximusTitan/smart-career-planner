import type { ReactNode } from "react";
import { StandingOllie } from "@/components/guide/Owl";

const STICKERS = [
  { emoji: "🚀", at: "left-[4%] top-[4%]", colour: "bg-violet-200" },
  { emoji: "🎨", at: "left-[11%] top-[38%]", colour: "bg-sky-200" },
  { emoji: "⚽", at: "left-[4%] top-[72%]", colour: "bg-emerald-200" },
  { emoji: "🩺", at: "right-[4%] top-[7%]", colour: "bg-rose-200" },
  { emoji: "🎵", at: "right-[11%] top-[41%]", colour: "bg-fuchsia-200" },
  { emoji: "✈️", at: "right-[4%] top-[75%]", colour: "bg-cyan-200" },
];

/** The playful setting shared by the sign-in and sign-up pages: a colourful sky, Ollie and one bright card. */
export function AuthScene({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-violet-200 via-pink-50 to-sky-200"
      >
        <span className="animate-float absolute -top-24 -left-24 size-96 rounded-full bg-fuchsia-300 opacity-50 blur-3xl" />
        <span className="animate-float absolute -right-24 -bottom-24 size-[28rem] rounded-full bg-cyan-300 opacity-50 blur-3xl [animation-delay:-2.5s]" />
      </div>

      {/* The stickers scroll with the page and stop above the footer, so their colours never fade under it.
          Nothing around them is positioned, so they spread across the full width of the window. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-28 hidden h-[34rem] lg:block">
        {STICKERS.map((s, i) => (
          <span
            key={s.emoji}
            className={`animate-float absolute grid size-20 place-items-center rounded-full border-4 border-white text-4xl shadow-lg ${s.colour} ${s.at}`}
            style={{ animationDelay: `${i * -0.8}s` }}
          >
            {s.emoji}
          </span>
        ))}
      </div>

      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
          <StandingOllie mood="idle" className="h-28 w-auto shrink-0 sm:h-40" />
          <div className="animate-rise rounded-[2rem] border-4 border-violet-200 bg-white px-4 py-3 shadow-lg sm:rounded-bl-md sm:px-6 sm:py-4">
            <h1 className="text-2xl font-black text-violet-950 sm:text-3xl">{title}</h1>
            <p className="text-base font-bold text-violet-700 sm:text-lg">{text}</p>
          </div>
        </div>
        {children}
      </div>
    </>
  );
}

/** The bright-edged card that holds the form. */
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div className="animate-rise rounded-[2.5rem] bg-gradient-to-br from-violet-500 via-fuchsia-500 to-sky-500 p-1.5 shadow-2xl">
      <div className="rounded-[2.2rem] bg-white p-6">{children}</div>
    </div>
  );
}

/** The line under the card that leads to the other page. */
export function AuthSwitch({ children }: { children: ReactNode }) {
  return (
    <p className="mx-auto w-fit rounded-full bg-white/90 px-6 py-2 text-center text-lg font-semibold shadow-md">
      {children}
    </p>
  );
}
