import Link from "next/link";
import { Button } from "@/components/ui";
import type { Career } from "@/lib/types";

/** Always shows where the student is heading and the one mission to do next. */
export function GoalBar({
  goal,
  done,
  disabled,
  onOpen,
  onHelp,
  onFinish,
}: {
  goal: Career;
  done: string[];
  disabled: boolean;
  /** Makes the goal the selected career before opening the map or plan pages. */
  onOpen: () => void;
  onHelp: (mission: string) => void;
  onFinish: (mission: string) => void;
}) {
  const missions = goal.roadmap.map((s) => s.mission);
  const finished = missions.filter((m) => done.includes(m)).length;
  const next = missions.find((m) => !done.includes(m));
  const link = "text-base font-extrabold text-violet-700 underline underline-offset-4 hover:text-violet-900";

  return (
    <section
      aria-label="My goal"
      className="w-full space-y-2 rounded-3xl border-2 border-violet-300 bg-white p-3 text-left"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-lg font-black text-violet-950">
          🎯 {goal.emoji} {goal.title}
          <span className="ml-2 text-base font-bold text-slate-600">
            {finished} of {missions.length} done
          </span>
        </p>
        <span className="flex gap-3">
          <Link href="/map" onClick={onOpen} className={link}>
            My map
          </Link>
          <Link href="/plan" onClick={onOpen} className={link}>
            My plan
          </Link>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-violet-100" aria-hidden>
        <div
          className="h-full rounded-full bg-emerald-500 transition-all duration-700"
          style={{ width: `${(finished / Math.max(missions.length, 1)) * 100}%` }}
        />
      </div>
      {next ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 flex-1 text-base font-bold text-violet-900">⭐ Next mission: {next}</p>
          <span className="flex gap-2">
            <Button
              variant="secondary"
              className="!px-3 !py-1 text-sm"
              disabled={disabled}
              onClick={() => onHelp(next)}
            >
              Help me
            </Button>
            <Button
              variant="success"
              className="!px-3 !py-1 text-sm"
              disabled={disabled}
              onClick={() => onFinish(next)}
            >
              I did it!
            </Button>
          </span>
        </div>
      ) : (
        <p className="animate-rise text-base font-black text-emerald-800">
          🏆 You finished every mission. Amazing work!
        </p>
      )}
    </section>
  );
}
