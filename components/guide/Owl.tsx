"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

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
  /** Eyes shut in a big smile. */
  happy: boolean;
  /** Sticks its tongue out. */
  tongue: boolean;
};

const STILL: Pose = {
  tilt: 0,
  turn: 0,
  ruffled: false,
  drowsy: false,
  wink: false,
  hop: false,
  flutter: false,
  happy: false,
  tongue: false,
};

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
  { happy: true },
  { tongue: true, tilt: -12 },
  { happy: true, tilt: 12, hop: true },
  { wink: true, tongue: true },
];

const between = (low: number, high: number) => low + Math.random() * (high - low);

/**
 * How a perched owl behaves: it holds still, then moves its head sharply, puffs its feathers, dozes
 * for a moment or pulls a cheeky face. Its eyes follow the pointer.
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
  "M82 140 C40 100 -20 86 -66 100 Q-86 114 -58 122 Q-76 142 -44 142 Q-54 164 -22 160 Q-26 184 4 172 Q8 194 34 180 Q46 196 60 184 L82 196 Z";

// Large, round, matching eyes: big pupils keep them soft and friendly.
const EYES = [85, 155].map((cx) => ({ cx, cy: 92, r: 27 }));

// The three floppy points of the joker hat, each ending in a bell.
const HAT_TAILS = [
  { d: "M90 30 C94 -4 120 -24 158 -14 C136 -4 140 14 150 30 Z", colour: "#7c3aed", bell: [160, -13] },
  { d: "M62 46 C56 4 20 -4 8 40 C28 24 48 30 96 28 Z", colour: "#ec4899", bell: [9, 43] },
  { d: "M178 46 C184 4 220 -4 232 40 C212 24 192 30 144 28 Z", colour: "#0ea5e9", bell: [231, 43] },
];

/** The whole owl: moves like a real one, dressed up as a cheerful joker. */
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
  const pupil = mood === "listening" ? 18 : mood === "thinking" ? 14 : 16;

  return (
    <svg
      ref={owl}
      viewBox="0 -26 240 326"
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
        {EYES.map((eye) => (
          <clipPath key={eye.cx} id={`${id}eye${eye.cx}`}>
            <circle cx={eye.cx} cy={eye.cy} r={eye.r} />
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
        {/* pom-pom buttons */}
        {[
          { y: 198, colour: "#7c3aed" },
          { y: 221, colour: "#0ea5e9" },
          { y: 244, colour: "#ec4899" },
        ].map((button) => (
          <g key={button.y}>
            <circle cx="120" cy={button.y} r="9" fill={button.colour} stroke="#fff" strokeWidth="2" />
            <circle cx="117" cy={button.y - 3} r="2.5" fill="#fff" opacity="0.8" />
          </g>
        ))}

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
              <circle cx="66" cy="150" r="5" fill="#ec4899" />
              <circle cx="57" cy="174" r="5" fill="#38bdf8" />
              <circle cx="75" cy="192" r="4.5" fill="#fff" />
            </g>
          ))}

        {/* an enormous spotty bow tie */}
        <path
          d="M120 168 L76 148 Q66 170 76 192 Z M120 168 L164 148 Q174 170 164 192 Z"
          fill="#ec4899"
          stroke="#9d174d"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <g fill="#fff">
          {[
            [82, 160],
            [84, 180],
            [98, 170],
            [142, 170],
            [156, 160],
            [158, 180],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="3.5" />
          ))}
        </g>
        <circle cx="120" cy="168" r="11" fill="#7c3aed" stroke="#4c1d95" strokeWidth="3" />

        {/* head: moves in quick, sharp turns */}
        <g className="owl-head" style={{ transform: head }}>
          <path
            d="M56 62 C62 36 90 28 120 28 C150 28 178 36 184 62 C200 92 192 134 160 148 C138 158 102 158 80 148 C48 134 40 92 56 62 Z"
            fill={url("body")}
          />

          <g className="owl-face" style={{ transform: face }}>
            {/* facial disc */}
            <path
              d="M120 66 C104 48 60 52 58 94 C56 130 94 148 120 140 C146 148 184 130 182 94 C180 52 136 48 120 66 Z"
              fill={url("disc")}
              stroke="#7a5536"
              strokeWidth="4"
            />
            {EYES.map(({ cx, cy, r }) => {
              const shut = 2 * r + 2;
              return (
                <g key={cx}>
                  <circle cx={cx} cy={cy} r={r + 2} fill="#a8774f" />
                  <g clipPath={url(`eye${cx}`)}>
                    <circle cx={cx} cy={cy} r={r} fill="#fff" />
                    <g className="owl-gaze" style={{ transform: `translate(${gaze.x}px, ${gaze.y}px)` }}>
                      <circle className="owl-pupil" cx={cx} cy={cy} r={pupil} fill="#3a2314" />
                      <circle cx={cx + 6} cy={cy - 7} r="6" fill="#fff" />
                      <circle cx={cx - 6} cy={cy + 7} r="3" fill="#fff" />
                    </g>
                    {/* eyelid, drawn down from above */}
                    <g
                      className="owl-lid-rest"
                      style={{
                        transform: `translateY(${pose.wink && cx === 155 ? shut : pose.drowsy ? shut / 2 : 0}px)`,
                      }}
                    >
                      <g className="owl-blink" style={{ "--shut": `${shut}px` } as CSSProperties}>
                        <rect
                          x={cx - r - 3}
                          y={cy - r - shut - 3}
                          width={2 * r + 6}
                          height={shut + 2}
                          rx="22"
                          fill="#e3c39a"
                        />
                        <path
                          d={`M${cx - r + 8} ${cy - r - 14} q${r - 8} 12 ${2 * r - 16} 0`}
                          stroke="#7a5536"
                          strokeWidth="4"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </g>
                    </g>
                    {pose.happy && (
                      <g>
                        <circle cx={cx} cy={cy} r={r} fill="#e3c39a" />
                        <path
                          d={`M${cx - 16} ${cy + 6} Q${cx} ${cy - 16} ${cx + 16} ${cy + 6}`}
                          stroke="#5b3a22"
                          strokeWidth="5"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </g>
                    )}
                  </g>
                </g>
              );
            })}

            {/* rosy cheeks */}
            <g fill="#fb7185" opacity="0.6">
              <circle cx="68" cy="128" r="10" />
              <circle cx="172" cy="128" r="10" />
            </g>

            {/* a small smile, or a beak that chatters while talking */}
            {mood === "speaking" ? (
              <path className="owl-jaw" d="M108 122 Q110 146 120 146 Q130 146 132 122 Z" fill="#c2640c" />
            ) : (
              <path d="M101 133 Q120 150 139 133" stroke="#8a5a34" strokeWidth="4" strokeLinecap="round" fill="none" />
            )}
            {pose.tongue && <path d="M112 140 Q111 157 120 157 Q129 157 128 140 Z" fill="#fb7185" />}
            {/* little round beak */}
            <path d="M107 112 Q120 103 133 112 Q130 126 120 132 Q110 126 107 112 Z" fill="#fb923c" />
            <ellipse cx="115" cy="112" rx="4" ry="2.5" fill="#fff" opacity="0.7" />
          </g>

          {/* the joker hat */}
          {HAT_TAILS.map((tail, i) => (
            <g key={tail.colour} className="owl-jingle" style={{ animationDelay: `${i * -0.7}s` }}>
              <path d={tail.d} fill={tail.colour} stroke="#4c1d95" strokeWidth="2.5" strokeLinejoin="round" />
              <circle cx={tail.bell[0]} cy={tail.bell[1]} r="9" fill="#fff" stroke="#64748b" strokeWidth="2.5" />
              <path
                d={`M${tail.bell[0] - 5} ${tail.bell[1] + 3} h10`}
                stroke="#475569"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          ))}
          <path
            d="M54 60 Q120 26 186 60 L182 40 Q120 4 58 40 Z"
            fill="#6d28d9"
            stroke="#4c1d95"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <g>
            {[
              [72, 43, "#fff"],
              [96, 33, "#f472b6"],
              [120, 31, "#fff"],
              [144, 33, "#38bdf8"],
              [168, 43, "#fff"],
            ].map(([x, y, colour]) => (
              <path key={x} d={`M${x} ${Number(y) - 8} l6 8 l-6 8 l-6 -8 Z`} fill={String(colour)} />
            ))}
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
        {[
          { leg: 96, x: 84 },
          { leg: 144, x: 156 },
        ].map((shoe) => (
          <g key={shoe.leg}>
            <path d={`M${shoe.leg} 252 v14`} stroke="#c9a05a" strokeWidth="9" strokeLinecap="round" />
            <ellipse cx={shoe.x} cy="274" rx="28" ry="14" fill="#ef4444" stroke="#991b1b" strokeWidth="3" />
            <ellipse cx={shoe.x - 10} cy="268" rx="8" ry="3.5" fill="#fff" opacity="0.7" />
            <circle cx={shoe.leg} cy="264" r="6" fill="#fff" />
          </g>
        ))}
      </g>

      {mood === "thinking" && (
        <g fill="#d92a64">
          {[204, 220, 238].map((x, i) => (
            <circle
              key={x}
              className="ollie-dot"
              style={{ animationDelay: `${i * 0.2}s` }}
              cx={x}
              cy={96 - i * 14}
              r={4 + i * 1.5}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
