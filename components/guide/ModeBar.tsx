/** The same switch on both screens of the new version: talk with Ollie, or write to him. */
export function ModeBar({ mode, onChange }: { mode: "talk" | "write"; onChange: (mode: "talk" | "write") => void }) {
  return (
    <div
      role="group"
      aria-label="How to chat with Ollie"
      className="inline-flex gap-1 rounded-full border-2 border-violet-200 bg-white p-1 shadow-sm"
    >
      {(["talk", "write"] as const).map((m) => (
        <button
          key={m}
          aria-pressed={mode === m}
          onClick={(e) => {
            // On the talking screen, a tap elsewhere also means "tap Ollie".
            e.stopPropagation();
            if (mode !== m) onChange(m);
          }}
          className={`rounded-full px-5 py-2 text-base font-extrabold transition focus-visible:outline-4 focus-visible:outline-sky-400 ${
            mode === m ? "bg-violet-600 text-white" : "text-violet-800 hover:bg-violet-100"
          }`}
        >
          {m === "talk" ? "🎤 Talk" : "⌨️ Write"}
        </button>
      ))}
    </div>
  );
}
