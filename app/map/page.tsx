"use client";

import { useRouter } from "next/navigation";
import { NeedJobs } from "@/components/NeedJobs";
import { Button, ButtonLink, Card } from "@/components/ui";
import { Loading } from "@/components/Loading";
import { stageLabels } from "@/lib/options";
import { useStore } from "@/lib/store";

export default function AdventureMap() {
  const router = useRouter();
  const { ready, selected, profile, findJobs, loading, error } = useStore();

  if (!ready) return <Loading />;
  if (!selected) return <NeedJobs />;

  // A map made for a different grade (older saved jobs, or the grade changed) needs a refresh.
  const wanted = stageLabels(profile.grade);
  const stale = selected.roadmap.some((s, i) => s.grade !== wanted[i]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black text-violet-950">Your adventure map 🗺️</h1>
          <p className="text-lg font-semibold text-slate-600">
            Your path to becoming a {selected.title} {selected.emoji}
          </p>
        </div>
        <ButtonLink href="/detail" variant="ghost">
          ← Back to {selected.title}
        </ButtonLink>
      </div>

      {stale && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-amber-100 p-4">
          <p className="text-lg font-bold text-amber-900">
            This map was made for a different grade. Want a fresh one for Grade {profile.grade}?
          </p>
          <Button onClick={() => findJobs()} disabled={loading}>
            {loading ? "Ollie is thinking…" : "Update my map ✨"}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-2xl bg-red-100 p-3 text-lg font-bold text-red-800">
          {error}
        </p>
      )}

      <ol className="grid gap-4 md:grid-cols-4">
        {selected.roadmap.map((stage, i) => {
          // The first stage is always the student's own grade.
          const current = !stale && profile.grade !== null && i === 0;
          return (
            <li key={stage.grade} className="relative">
              <Card className={`h-full space-y-3 ${current ? "border-orange-400 ring-4 ring-orange-200" : ""}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-black text-violet-900">{stage.grade}</h2>
                  {current && (
                    <span className="rounded-full bg-orange-500 px-2 py-0.5 text-sm font-extrabold text-white">
                      You are here
                    </span>
                  )}
                </div>
                <p className="text-lg font-bold">📚 {stage.subjects}</p>
                <p className="rounded-xl bg-sky-50 p-2 text-lg font-semibold">🧪 {stage.tryIt}</p>
                <p className="rounded-xl bg-amber-50 p-2 text-lg font-extrabold text-amber-900">
                  ⭐ {i === selected.roadmap.length - 1 ? "Next goal" : "Mission"}: {stage.mission}
                </p>
              </Card>
            </li>
          );
        })}
      </ol>

      <div className="flex justify-center gap-3">
        <Button variant="secondary" onClick={() => router.push("/jobs")}>
          Explore more jobs
        </Button>
        <Button variant="success" onClick={() => router.push("/plan")}>
          Save my plan 🚀
        </Button>
      </div>
    </div>
  );
}
