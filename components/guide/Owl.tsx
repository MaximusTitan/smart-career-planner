"use client";

import { useEffect, useId, useRef, useState } from "react";

/** What Ollie is doing, which changes how he moves. */
export type Mood = "idle" | "listening" | "thinking" | "speaking";

type Pose = {
  /** Head tilted to one side, in degrees. */
  tilt: number;
  /** Head swivelled left (-1) or right (1). */
  turn: number;
  /** Feathers puffed up. */
  ruffled: boolean;
  /** Eyes half closed, as owls do when content. */
  drowsy: boolean;
  wink: boolean;
  /** A little jump on the branch. */
  hop: boolean;
  /** A quick shake of the wings without leaving the perch. */
  flutter: boolean;
};

const STILL: Pose = { tilt: 0, turn: 0, ruffled: false, drowsy: false, wink: false, hop: false, flutter: false };

const IDLE_HABITS: Partial<Pose>[] = [
  { turn: -1 },
  { turn: 1 },
  { tilt: 20 },
  { tilt: -20 },
  { ruffled: true },
  { drowsy: true },
  { wink: true, tilt: 10 },
  { hop: true },
  { hop: true, flutter: true },
  { flutter: true },
];

const between = (low: number, high: number) => low + Math.random() * (high - low);

/**
 * How a perched owl behaves: it holds still, then moves its head sharply, puffs its feathers or
 * dozes for a moment. Its eyes follow the pointer.
 */
function useOwlManners(mood: Mood, flying: boolean) {
  const [pose, setPose] = useState<Pose>(STILL);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const owl = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const act = () => {
      if (mood === "listening") {
        // Leans its head toward the speaker, now and then switching sides.
        setPose({ ...STILL, tilt: Math.random() < 0.5 ? 14 : -14 });
        timer = setTimeout(act, between(2000, 3500));
      } else if (mood === "thinking") {
        setPose({ ...STILL, turn: Math.random() < 0.5 ? 1 : -1, tilt: between(-10, 10) });
        timer = setTimeout(act, between(800, 1400));
      } else if (mood === "speaking") {
        setPose({ ...STILL, tilt: between(-7, 7), turn: between(-0.3, 0.3) });
        timer = setTimeout(act, between(900, 1600));
      } else {
        setPose({ ...STILL, ...IDLE_HABITS[Math.floor(Math.random() * IDLE_HABITS.length)] });
        // Back to stillness before the next habit.
        timer = setTimeout(
          () => {
            setPose(STILL);
            timer = setTimeout(act, between(500, 1800));
          },
          between(700, 1500),
        );
      }
    };
    timer = setTimeout(act, 700);
    return () => clearTimeout(timer);
  }, [mood]);

  useEffect(() => {
    const watch = (e: PointerEvent) => {
      const box = owl.current?.getBoundingClientRect();
      if (!box) return;
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 3);
      const far = Math.max(Math.hypot(dx, dy), 220);
      setGaze({ x: (dx / far) * 7, y: (dy / far) * 6 });
    };
    window.addEventListener("pointermove", watch);
    return () => window.removeEventListener("pointermove", watch);
  }, []);

  return { owl, pose: flying ? STILL : pose, gaze };
}

// One folded wing and one spread wing are drawn for the left side, then mirrored.
const FOLDED_WING = "M68 130 C34 150 30 205 52 248 L60 232 L66 252 L74 230 L82 244 C96 205 92 160 68 130 Z";
const SPREAD_WING =
  "M82 140 C40 96 -20 78 -82 92 L-54 108 L-90 120 L-52 130 L-80 150 L-40 152 L-56 176 L-16 166 L-24 192 L14 176 L12 200 L48 180 L82 196 Z";

/** The whole owl, drawn to look and move like a real one. */
export function StandingOllie({
  mood,
  flying = false,
  className = "h-full max-h-80 w-auto lg:w-full",
}: {
  mood: Mood;
  /** Spreads and beats the wings, leaving the branch. */
  flying?: boolean;
  className?: string;
}) {
  const { owl, pose, gaze } = useOwlManners(mood, flying);
  const id = useId();
  const url = (name: string) => `url(#${id}${name})`;
  const head = `rotate(${pose.tilt}deg)`;
  const face = `translateX(${pose.turn * 17}px) scaleX(${1 - Math.abs(pose.turn) * 0.12})`;
  const pupil = mood === "listening" ? 15 : mood === "thinking" ? 9 : 12;

  return (
    <svg
      ref={owl}
      viewBox="0 0 240 300"
      role="img"
      aria-label="Ollie the owl"
      className={`overflow-visible ${pose.hop ? "owl-hop" : ""} ${className}`}
    >
      <defs>
        <radialGradient id={`${id}body`} cx="0.5" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#b98a5e" />
          <stop offset="1" stopColor="#5f4029" />
        </radialGradient>
        <radialGradient id={`${id}disc`} cx="0.5" cy="0.5" r="0.55">
          <stop offset="0.35" stopColor="#fbf3e4" />
          <stop offset="1" stopColor="#d8bd95" />
        </radialGradient>
        <radialGradient id={`${id}iris`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.45" stopColor="#ffd23f" />
          <stop offset="0.85" stopColor="#f08c00" />
          <stop offset="1" stopColor="#8a4b00" />
        </radialGradient>
        {[84, 156].map((cx) => (
          <clipPath key={cx} id={`${id}eye${cx}`}>
            <circle cx={cx} cy="92" r="25" />
          </clipPath>
        ))}
      </defs>

      {/* The perch, left behind when it flies */}
      <g style={{ opacity: flying ? 0 : 1, transition: "opacity 0.25s" }}>
        <path d="M4 274 C60 262 150 284 236 266" stroke="#6b4a2f" strokeWidth="15" strokeLinecap="round" fill="none" />
        <path d="M18 270 C80 262 150 276 220 265" stroke="#8d6845" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M196 272 q16 14 34 16" stroke="#6b4a2f" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d="M228 288 q4 -16 18 -14 q-2 14 -18 14 Z M22 268 q-16 -12 -10 -24 q14 6 10 24 Z" fill="#5d9c59" />
      </g>

      {/* tail */}
      <path d="M96 232 L88 296 L104 280 L112 300 L120 282 L128 300 L136 280 L152 296 L144 232 Z" fill="#4e3422" />

      {(flying || pose.flutter) && (
        <g>
          {[false, true].map((mirrored) => (
            <g key={String(mirrored)} transform={mirrored ? "matrix(-1 0 0 1 240 0)" : undefined}>
              <g className="owl-flap">
                <path d={SPREAD_WING} fill="#6d4a30" stroke="#4e3422" strokeWidth="2" />
                <path
                  d="M70 138 C30 112 -10 104 -50 106 M66 156 C34 140 6 136 -22 140"
                  stroke="#c9a67c"
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          ))}
        </g>
      )}

      <g className={`owl-body ${pose.ruffled ? "owl-ruffled" : ""}`}>
        {/* body and breast feathers */}
        <path
          d="M120 104 C180 106 196 160 188 204 C180 250 150 264 120 264 C90 264 60 250 52 204 C44 160 60 106 120 104 Z"
          fill={url("body")}
        />
        <path
          d="M120 142 C158 144 166 184 156 218 C148 246 134 256 120 256 C106 256 92 246 84 218 C74 184 82 144 120 142 Z"
          fill="#ecd9b8"
        />
        <g stroke="#9a7048" strokeWidth="3.5" strokeLinecap="round" fill="none">
          {[162, 182, 202, 222, 240].map((y, row) =>
            [-24, -8, 8, 24]
              .filter((x) => row < 4 || Math.abs(x) < 10)
              .map((x) => <path key={`${y}${x}`} d={`M${120 + x + (row % 2) * 7 - 7} ${y} l4 9 l4 -9`} />),
          )}
        </g>

        {!flying &&
          !pose.flutter &&
          [false, true].map((mirrored) => (
            <g key={String(mirrored)} transform={mirrored ? "matrix(-1 0 0 1 240 0)" : undefined}>
              <path d={FOLDED_WING} fill="#6d4a30" stroke="#4e3422" strokeWidth="2" />
              <path
                d="M62 156 q-12 22 -8 48 M74 168 q-8 20 -6 42"
                stroke="#c9a67c"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
              />
              <g fill="#e6cfa8">
                <circle cx="66" cy="150" r="3" />
                <circle cx="57" cy="171" r="3" />
                <circle cx="74" cy="185" r="2.5" />
              </g>
            </g>
          ))}

        {/* head: moves in quick, sharp turns */}
        <g className="owl-head" style={{ transform: head }}>
          <path
            d="M56 62 L50 8 L92 36 C108 30 132 30 148 36 L190 8 L184 62 C200 92 192 134 160 148 C138 158 102 158 80 148 C48 134 40 92 56 62 Z"
            fill={url("body")}
          />
          <g fill="#4e3422">
            <path d="M54 14 L66 34 L54 44 Z" />
            <path d="M186 14 L174 34 L186 44 Z" />
          </g>
          <g stroke="#4e3422" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M96 44 l4 8 M112 40 l2 9 M128 40 l-2 9 M144 44 l-4 8" />
          </g>

          <g className="owl-face" style={{ transform: face }}>
            {/* facial disc */}
            <path
              d="M120 66 C104 48 60 52 58 94 C56 130 94 148 120 140 C146 148 184 130 182 94 C180 52 136 48 120 66 Z"
              fill={url("disc")}
              stroke="#7a5536"
              strokeWidth="4"
            />
            {[84, 156].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="92" r="28" fill="#5f4029" />
                <g clipPath={url(`eye${cx}`)}>
                  <circle cx={cx} cy="92" r="25" fill={url("iris")} />
                  <g className="owl-gaze" style={{ transform: `translate(${gaze.x}px, ${gaze.y}px)` }}>
                    <circle className="owl-pupil" cx={cx} cy="92" r={pupil} fill="#14100c" />
                    <circle cx={cx + 6} cy="85" r="4.5" fill="#fff" />
                    <circle cx={cx - 6} cy="99" r="2" fill="#fff" opacity="0.7" />
                  </g>
                  {/* eyelid, drawn down from above */}
                  <g
                    className="owl-lid-rest"
                    style={{ transform: `translateY(${pose.wink && cx === 156 ? 54 : pose.drowsy ? 28 : 0}px)` }}
                  >
                    <g className="owl-blink">
                      <rect x={cx - 28} y="12" width="56" height="54" rx="22" fill="#c9a67c" />
                      <path d={`M${cx - 24} 64 q24 8 48 0`} stroke="#7a5536" strokeWidth="3" fill="none" />
                    </g>
                  </g>
                </g>
              </g>
            ))}
            {/* brows */}
            <path
              d="M56 70 Q84 52 112 74 M184 70 Q156 52 128 74"
              stroke="#5f4029"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            {/* hooked beak; the lower part opens while it talks */}
            <path className={mood === "speaking" ? "owl-jaw" : ""} d="M111 118 L129 118 L120 134 Z" fill="#8a6a1f" />
            <path
              d="M110 104 C110 98 130 98 130 104 C130 116 125 126 120 132 C115 126 110 116 110 104 Z"
              fill="#d9a62e"
            />
            <path d="M116 104 q-2 10 3 20" stroke="#f6d679" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
        </g>
      </g>

      {/* feet: gripping the branch, or tucked up in flight */}
      <g
        style={{
          transform: flying ? "translateY(-16px) scale(0.9)" : "none",
          transformOrigin: "120px 262px",
          transition: "transform 0.3s",
        }}
      >
        {[96, 144].map((x) => (
          <g key={x} strokeLinecap="round" fill="none">
            <path
              d={`M${x} 254 v12 M${x} 264 q-14 2 -16 12 M${x} 264 v15 M${x} 264 q14 2 16 12`}
              stroke="#c9a05a"
              strokeWidth="7"
            />
            <path
              d={`M${x - 16} 276 q-1 5 2 8 M${x} 279 q0 5 2 8 M${x + 16} 276 q1 5 -2 8`}
              stroke="#2b2118"
              strokeWidth="3.5"
            />
          </g>
        ))}
      </g>

      {mood === "thinking" && (
        <g fill="#d92a64">
          {[196, 212, 232].map((x, i) => (
            <circle
              key={x}
              className="ollie-dot"
              style={{ animationDelay: `${i * 0.2}s` }}
              cx={x}
              cy={32 - i * 12}
              r={4 + i * 1.5}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
