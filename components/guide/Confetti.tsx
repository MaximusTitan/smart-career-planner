const PIECES = ["🎉", "⭐", "✨", "🎊", "💜", "🌟", "🪶"];

/** A short shower of celebration. Give it a new key to set it off again. */
export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          className="confetti-piece absolute -top-10 text-3xl"
          style={{
            left: `${(i * 37) % 100}%`,
            animationDelay: `${(i % 9) * 0.12}s`,
            animationDuration: `${2 + (i % 5) * 0.35}s`,
          }}
        >
          {PIECES[i % PIECES.length]}
        </span>
      ))}
    </div>
  );
}
