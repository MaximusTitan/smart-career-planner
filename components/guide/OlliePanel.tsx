import { Button } from "@/components/ui";

export type Mood = "idle" | "listening" | "thinking" | "speaking";

const STATUS: Record<Mood, string> = {
  idle: "Talk to me or type!",
  listening: "I'm listening…",
  thinking: "Hmm, let me think…",
  speaking: "Tap me to stop",
};

/** Ollie standing beside the chat: shows what he is doing and holds the voice buttons. */
export function OlliePanel({
  mood,
  talking,
  canListen,
  canSpeak,
  muted,
  problem,
  disabled,
  onTalk,
  onTap,
  onMute,
}: {
  mood: Mood;
  /** True during a spoken conversation. */
  talking: boolean;
  canListen: boolean;
  canSpeak: boolean;
  muted: boolean;
  problem: string | null;
  disabled: boolean;
  /** Starts or stops the spoken conversation. */
  onTalk: () => void;
  /** Tapping Ollie: stops him talking, or repeats what he last said. */
  onTap: () => void;
  onMute: () => void;
}) {
  const listening = mood === "listening";

  return (
    <aside
      aria-label="Ollie"
      className="flex shrink-0 items-center gap-3 lg:w-52 lg:flex-col lg:justify-end lg:self-stretch lg:pb-2"
    >
      <button
        onClick={onTap}
        aria-label={mood === "speaking" ? "Stop Ollie talking" : "Hear Ollie say it again"}
        className="relative h-24 shrink-0 rounded-3xl focus-visible:outline-4 focus-visible:outline-sky-400 lg:h-auto lg:min-h-0 lg:w-full lg:shrink"
      >
        {listening && (
          <>
            <span aria-hidden className="ollie-ring absolute inset-x-4 top-4 aspect-square rounded-full" />
            <span
              aria-hidden
              className="ollie-ring absolute inset-x-4 top-4 aspect-square rounded-full [animation-delay:0.7s]"
            />
          </>
        )}
        <StandingOllie mood={mood} />
      </button>

      <div className="min-w-0 flex-1 space-y-2 lg:w-full lg:flex-none lg:text-center">
        <p role="status" className="text-base font-black text-violet-900 lg:text-lg">
          {talking && mood === "idle" ? "Your turn…" : STATUS[mood]}
        </p>
        <div className="flex flex-wrap items-center gap-2 lg:justify-center">
          {canListen && (
            <Button
              variant={talking ? "success" : "primary"}
              className="!px-4 !py-2 text-base"
              disabled={disabled && !talking}
              onClick={onTalk}
              aria-pressed={talking}
            >
              {talking ? "⏹ Stop" : "🎤 Talk"}
            </Button>
          )}
          {canSpeak && (
            <Button variant="secondary" className="!px-3 !py-2 text-base" onClick={onMute} aria-pressed={muted}>
              {muted ? "🔇 Voice off" : "🔊 Voice on"}
            </Button>
          )}
        </div>
        {problem && (
          <p role="alert" className="text-sm font-bold text-red-700">
            {problem}
          </p>
        )}
        <p className="text-xs font-semibold text-slate-500 lg:text-sm">
          {canListen
            ? "I listen after I speak. Type or tap Stop to turn the mic off. Your browser processes your voice, so don't say your address or school."
            : "To talk to me, try Chrome, Edge or Safari."}
        </p>
      </div>
    </aside>
  );
}

/** The whole owl, feet and all. Its moves come from the ollie-* classes in globals.css. */
function StandingOllie({ mood }: { mood: Mood }) {
  const thinking = mood === "thinking";
  const eyeY = thinking ? 78 : 86;

  return (
    <svg
      viewBox="0 0 200 290"
      role="img"
      aria-label="Ollie the owl standing"
      className="h-full max-h-80 w-auto lg:w-full"
    >
      <ellipse cx="100" cy="276" rx="62" ry="9" fill="#e9dce6" />
      {/* legs and feet */}
      <path d="M80 232 v30 M120 232 v30" stroke="#ff9f43" strokeWidth="10" strokeLinecap="round" />
      <path
        d="M62 270 L80 260 L98 270 M80 260 V272 M102 270 L120 260 L138 270 M120 260 V272"
        stroke="#ff9f43"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <g className="ollie-breathe">
        {/* wings */}
        <path d="M44 130 Q8 170 28 218 Q54 200 58 150 Z" fill="#8a5a3c" />
        <path
          className={mood === "speaking" || mood === "idle" ? "ollie-wave" : ""}
          d="M156 130 Q192 170 172 218 Q146 200 142 150 Z"
          fill="#8a5a3c"
        />
        {/* body */}
        <ellipse cx="100" cy="172" rx="58" ry="70" fill="#a9744f" />
        <ellipse cx="100" cy="188" rx="38" ry="48" fill="#f6dfb8" />
        <path
          d="M84 170 q8 8 16 0 q8 8 16 0 M84 192 q8 8 16 0 q8 8 16 0"
          stroke="#d9b98a"
          strokeWidth="3"
          fill="none"
        />
        {/* head */}
        <g className={listening(mood)}>
          <path d="M46 52 L56 12 L86 40 Z M154 52 L144 12 L114 40 Z" fill="#8a5a3c" />
          <ellipse cx="100" cy="90" rx="68" ry="60" fill="#a9744f" />
          <circle cx="72" cy="84" r="27" fill="#fff" />
          <circle cx="128" cy="84" r="27" fill="#fff" />
          <g className="ollie-blink">
            <circle cx="75" cy={eyeY} r="13" fill="#2b2118" />
            <circle cx="125" cy={eyeY} r="13" fill="#2b2118" />
            <circle cx="80" cy={eyeY - 5} r="4" fill="#fff" />
            <circle cx="130" cy={eyeY - 5} r="4" fill="#fff" />
          </g>
          {/* beak: the lower half moves while he talks */}
          <path className={mood === "speaking" ? "ollie-talk" : ""} d="M88 112 L112 112 L100 128 Z" fill="#e8791a" />
          <path d="M86 102 L114 102 L100 118 Z" fill="#ff9f43" />
        </g>
      </g>
      {thinking && (
        <g fill="#d92a64">
          {[160, 174, 190].map((x, i) => (
            <circle
              key={x}
              className="ollie-dot"
              style={{ animationDelay: `${i * 0.2}s` }}
              cx={x}
              cy={34 - i * 9}
              r={4 + i * 1.5}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

/** Ollie tilts his head to listen. */
const listening = (mood: Mood) => (mood === "listening" ? "ollie-tilt" : "");
