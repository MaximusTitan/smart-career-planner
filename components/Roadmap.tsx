import { Card } from "@/components/ui";
import type { Stage } from "@/lib/types";

/** The adventure map as a vertical timeline: the first stage is where the student is now, the last is the goal. */
export function Roadmap({
  stages,
  highlightFirst,
  done = [],
  compact = false,
}: {
  stages: Stage[];
  highlightFirst: boolean;
  /** Missions the student has finished. */
  done?: string[];
  /** Stacks each stage's boxes, for narrow columns. */
  compact?: boolean;
}) {
  return (
    <ol className="mx-auto max-w-3xl">
      {stages.map((stage, i) => {
        // The first stage is always the student's own grade.
        const current = highlightFirst && i === 0;
        const last = i === stages.length - 1;
        const finished = done.includes(stage.mission);
        return (
          <li key={stage.grade} className="relative pb-8 pl-16 last:pb-0">
            {!last && (
              <span
                aria-hidden
                className="absolute top-12 bottom-0 left-6 w-1 -translate-x-1/2 rounded-full bg-violet-200"
              />
            )}
            <span
              aria-hidden
              className={`absolute top-1 left-0 grid size-12 place-items-center rounded-full text-xl font-black ${
                finished
                  ? "bg-emerald-500 text-white"
                  : current
                    ? "bg-orange-500 text-white ring-4 ring-orange-200"
                    : last
                      ? "bg-emerald-500 text-white"
                      : "border-2 border-violet-300 bg-white text-violet-700"
              }`}
            >
              {finished ? "✓" : last ? "🏁" : i + 1}
            </span>
            <Card className={`space-y-4 ${current ? "border-orange-400 ring-4 ring-orange-100" : ""}`}>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-black text-violet-900">{stage.grade}</h2>
                {current && (
                  <span className="rounded-full bg-orange-500 px-3 py-0.5 text-sm font-extrabold text-white">
                    You are here
                  </span>
                )}
                {last && (
                  <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-sm font-extrabold text-emerald-800">
                    Goal
                  </span>
                )}
              </div>
              <div className={`grid gap-3 ${compact ? "" : "sm:grid-cols-3"}`}>
                <div className="space-y-1 rounded-2xl bg-violet-50 p-3">
                  <p className="text-sm font-extrabold tracking-wide text-violet-700 uppercase">📚 Study</p>
                  <p className="text-lg font-bold">{stage.subjects}</p>
                </div>
                <div className="space-y-1 rounded-2xl bg-sky-50 p-3">
                  <p className="text-sm font-extrabold tracking-wide text-sky-800 uppercase">🧪 Try it</p>
                  <p className="text-lg font-semibold">{stage.tryIt}</p>
                </div>
                <div className="space-y-1 rounded-2xl bg-emerald-50 p-3">
                  <p className="text-sm font-extrabold tracking-wide text-emerald-800 uppercase">
                    ⭐ {last ? "Next goal" : "Mission"}
                  </p>
                  <p className="text-lg font-extrabold text-emerald-900">{stage.mission}</p>
                </div>
              </div>
            </Card>
          </li>
        );
      })}
    </ol>
  );
}
