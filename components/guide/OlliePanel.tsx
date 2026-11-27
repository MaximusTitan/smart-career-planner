import { Button } from "@/components/ui";
import { StandingOllie } from "./Owl";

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
