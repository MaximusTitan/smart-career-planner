const STICKERS = [
  { emoji: "✏️", at: "left-[3%] top-[26%]", colour: "bg-violet-200" },
  { emoji: "🚀", at: "left-[9%] top-[52%]", colour: "bg-sky-200" },
  { emoji: "🎨", at: "left-[3%] top-[78%]", colour: "bg-emerald-200" },
  { emoji: "💡", at: "right-[3%] top-[28%]", colour: "bg-rose-200" },
  { emoji: "🪄", at: "right-[9%] top-[54%]", colour: "bg-fuchsia-200" },
  { emoji: "📚", at: "right-[3%] top-[80%]", colour: "bg-cyan-200" },
];

/** The colourful sky behind the writing page. A wide chat leaves less room at the sides, so "roomy" decides. */
export function WritingSky({ roomy }: { roomy: boolean }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-violet-200 via-pink-50 to-sky-200"
    >
      <span className="animate-float absolute -top-24 -left-24 size-96 rounded-full bg-fuchsia-300 opacity-50 blur-3xl" />
      <span className="animate-float absolute -right-24 -bottom-24 size-[28rem] rounded-full bg-cyan-300 opacity-50 blur-3xl [animation-delay:-2.5s]" />
      {STICKERS.map((s, i) => (
        <span
          key={s.emoji}
          className={`animate-float absolute hidden size-20 place-items-center rounded-full border-4 border-white text-4xl shadow-lg ${roomy ? "lg:grid" : "min-[1520px]:grid"} ${s.colour} ${s.at}`}
          style={{ animationDelay: `${i * -0.8}s` }}
        >
          {s.emoji}
        </span>
      ))}
    </div>
  );
}
