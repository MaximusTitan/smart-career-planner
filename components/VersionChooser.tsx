import { StandingOllie } from "@/components/guide/Owl";
import type { Version } from "@/lib/types";

const CHOICES: {
  version: Version;
  tag: string;
  title: string;
  text: string;
  emoji: string;
  perks: string[];
  colour: string;
  tilt: string;
}[] = [
  {
    version: "new",
    tag: "✨ New version",
    title: "Chat with Ollie",
    text: "Talk or write, and watch Ollie bring your dream job to life.",
    emoji: "🦉",
    perks: ["🎤 Talk out loud", "🪄 Magic answers", "🗺️ Your roadmap"],
    colour: "from-violet-600 via-fuchsia-600 to-rose-600",
    tilt: "hover:-rotate-2",
  },
  {
    version: "classic",
    tag: "🧩 Old version",
    title: "Quiz and steps",
    text: "Pick what you love, take the quiz and explore one step at a time.",
    emoji: "🎒",
    perks: ["❓ Fun quiz", "🥇 Job matches", "🏆 Your plan"],
    colour: "from-sky-700 via-cyan-700 to-emerald-700",
    tilt: "hover:rotate-2",
  },
];

const STICKERS = [
  { emoji: "🚀", at: "left-[4%] top-[22%]", colour: "bg-violet-200" },
  { emoji: "🎨", at: "left-[10%] top-[48%]", colour: "bg-sky-200" },
  { emoji: "⚽", at: "left-[3%] top-[74%]", colour: "bg-emerald-200" },
  { emoji: "🎵", at: "right-[4%] top-[24%]", colour: "bg-rose-200" },
  { emoji: "🔬", at: "right-[10%] top-[50%]", colour: "bg-fuchsia-200" },
  { emoji: "✈️", at: "right-[3%] top-[76%]", colour: "bg-cyan-200" },
];

/** Asks a signed-in student which way they want to use the app. */
export function VersionChooser({ name, onChoose }: { name: string; onChoose: (version: Version) => void }) {
  return (
    <>
      {/* A colourful sky with things to dream about */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-violet-200 via-pink-50 to-sky-200"
      >
        <span className="animate-float absolute -top-24 -left-24 size-96 rounded-full bg-fuchsia-300 opacity-50 blur-3xl" />
        <span className="animate-float absolute -right-24 -bottom-24 size-[28rem] rounded-full bg-cyan-300 opacity-50 blur-3xl [animation-delay:-2.5s]" />
        {STICKERS.map((s, i) => (
          <span
            key={s.emoji}
            className={`animate-float absolute hidden size-20 place-items-center rounded-full border-4 border-white text-4xl shadow-lg min-[1360px]:grid ${s.colour} ${s.at}`}
            style={{ animationDelay: `${i * -0.8}s` }}
          >
            {s.emoji}
          </span>
        ))}
      </div>

      <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 py-2 text-center">
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <StandingOllie mood="speaking" className="h-44 w-auto" />
          <div className="animate-rise rounded-[2rem] border-4 border-violet-200 bg-white px-6 py-4 shadow-lg sm:rounded-bl-md sm:text-left">
            <h1 className="text-3xl font-black text-violet-950 sm:text-4xl">Hoo-hoo{name ? `, ${name}` : ""}! 👋</h1>
            <p className="text-xl font-extrabold text-violet-700">Which adventure shall we take today?</p>
          </div>
        </div>

        <div className="grid w-full gap-6 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch">
          {CHOICES.map((c, i) => (
            <div key={c.version} className="contents">
              {i === 1 && (
                <span
                  aria-hidden
                  className="mx-auto grid size-14 animate-bounce place-items-center self-center rounded-full border-4 border-white bg-violet-950 text-lg font-black text-white shadow-lg"
                >
                  OR
                </span>
              )}
              <button
                onClick={() => onChoose(c.version)}
                className={`group animate-rise flex flex-col items-center gap-3 rounded-[2.5rem] border-4 border-white bg-gradient-to-br p-6 text-white shadow-xl transition duration-300 hover:-translate-y-3 hover:shadow-2xl focus-visible:outline-4 focus-visible:outline-sky-500 active:scale-95 ${c.colour} ${c.tilt}`}
                style={{ animationDelay: `${i * 0.15}s` }}
              >
                <span className="rounded-full bg-white px-4 py-1 text-sm font-extrabold text-violet-900">{c.tag}</span>
                <span
                  aria-hidden
                  className="grid size-28 place-items-center rounded-full bg-white/95 text-6xl shadow-inner transition duration-500 group-hover:scale-110 group-hover:rotate-[360deg]"
                >
                  {c.emoji}
                </span>
                <span className="text-3xl font-black">{c.title}</span>
                <span className="text-lg font-bold">{c.text}</span>
                <span className="flex flex-wrap justify-center gap-2">
                  {c.perks.map((perk) => (
                    <span key={perk} className="rounded-full bg-black/25 px-3 py-1 text-sm font-extrabold">
                      {perk}
                    </span>
                  ))}
                </span>
                <span className="mt-auto rounded-full bg-white px-6 py-2 text-lg font-black text-violet-900 shadow-md transition group-hover:px-10">
                  Let&apos;s go →
                </span>
              </button>
            </div>
          ))}
        </div>

        <p className="rounded-full bg-white/80 px-4 py-1 text-base font-bold text-violet-900">
          You can switch any time with the ⇄ button.
        </p>
      </div>
    </>
  );
}
