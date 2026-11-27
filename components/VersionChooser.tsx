import { Ollie } from "@/components/Ollie";
import type { Version } from "@/lib/types";

const CHOICES: { version: Version; emoji: string; tag: string; title: string; text: string }[] = [
  {
    version: "new",
    emoji: "💬",
    tag: "New version",
    title: "Chat with Ollie",
    text: "Tell Ollie your dream, see what jobs are really like and get a roadmap with missions.",
  },
  {
    version: "classic",
    emoji: "🧩",
    tag: "Old version",
    title: "Quiz and steps",
    text: "Fill in About me, take the quiz and explore your job matches one step at a time.",
  },
];

/** Asks a signed-in student which way they want to use the app. */
export function VersionChooser({ name, onChoose }: { name: string; onChoose: (version: Version) => void }) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 py-8 text-center">
      <Ollie size={120} className="animate-float" />
      <div className="space-y-2">
        <h1 className="text-4xl font-black text-violet-950">Hi{name ? ` ${name}` : ""}! How do you want to explore?</h1>
        <p className="text-xl font-semibold text-slate-600">Pick one. You can switch any time at the top of the page.</p>
      </div>
      <div className="grid w-full gap-4 sm:grid-cols-2">
        {CHOICES.map((c) => (
          <button
            key={c.version}
            onClick={() => onChoose(c.version)}
            className="animate-rise flex flex-col items-center gap-3 rounded-3xl border-4 border-violet-200 bg-white p-6 transition hover:-translate-y-1 hover:border-violet-600 hover:shadow-lg focus-visible:outline-4 focus-visible:outline-sky-400 active:scale-95"
          >
            <span className="rounded-full bg-violet-100 px-3 py-0.5 text-sm font-extrabold text-violet-800">{c.tag}</span>
            <span aria-hidden className="text-6xl">
              {c.emoji}
            </span>
            <span className="text-2xl font-black text-violet-900">{c.title}</span>
            <span className="text-lg font-semibold text-slate-600">{c.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
