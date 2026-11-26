import { Roadmap } from "@/components/Roadmap";
import { Button } from "@/components/ui";
import type { GuidePreview } from "@/lib/guide";
import type { Career } from "@/lib/types";

/** What one career looks like. Fields can still be arriving, so every part is optional while it streams. */
export function CareerShowcase({
  career,
  disabled,
  onReply,
  onGoal,
  goal,
  done,
  building,
}: {
  career: Partial<GuidePreview>;
  disabled: boolean;
  onReply: (text: string) => void;
  onGoal: (career: Partial<GuidePreview>) => void;
  /** The student's current goal, if they have one. */
  goal?: Career;
  done: string[];
  /** True while this career's missions are being written. */
  building: boolean;
}) {
  const moments = career.moments ?? [];
  const isGoal = Boolean(career.title) && goal?.title === career.title;

  return (
    <article className="animate-rise overflow-hidden rounded-3xl border-2 border-violet-100 bg-white shadow-lg">
      <header className="bg-gradient-to-br from-violet-600 via-violet-500 to-brand-orange px-5 py-6 text-white">
        <div className="flex items-center gap-4">
          <span aria-hidden className="animate-float text-6xl">
            {career.emoji}
          </span>
          <div className="min-w-0">
            <h2 className="text-3xl leading-tight font-black">{career.title}</h2>
            <p className="text-lg font-semibold">{career.tagline}</p>
          </div>
        </div>
        {career.place && (
          <p className="mt-3 inline-block rounded-full bg-black/20 px-3 py-1 text-base font-bold">📍 {career.place}</p>
        )}
      </header>

      <div className="space-y-5 p-5">
        {moments.length > 0 && (
          <section>
            <h3 className="mb-3 text-xl font-black text-violet-900">A day you could have</h3>
            <ol>
              {moments.map((m, i) => (
                <li key={i} className="animate-rise relative flex gap-3 pb-4 last:pb-0">
                  {i < moments.length - 1 && (
                    <span aria-hidden className="absolute top-12 bottom-0 left-6 w-0.5 bg-violet-200" />
                  )}
                  <span
                    aria-hidden
                    className="grid size-12 shrink-0 place-items-center rounded-full bg-violet-100 text-2xl"
                  >
                    {m?.emoji}
                  </span>
                  <div>
                    <p className="text-base font-black text-violet-900">
                      <span className="mr-2 text-violet-600">{m?.time}</span>
                      {m?.title}
                    </p>
                    <p className="text-base font-semibold text-slate-600">{m?.story}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        <Tags title="Skills you use" items={career.skills} className="bg-sky-100 text-sky-900" />
        <Tags title="Things in your hands" items={career.tools} className="bg-amber-100 text-amber-900" />

        {(career.great || career.tricky) && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-emerald-50 p-3">
              <p className="font-black text-emerald-800">💛 The best part</p>
              <p className="text-base font-semibold">{career.great}</p>
            </div>
            <div className="rounded-2xl bg-orange-50 p-3">
              <p className="font-black text-orange-800">🧗 The tricky part</p>
              <p className="text-base font-semibold">{career.tricky}</p>
            </div>
          </div>
        )}

        {career.tryToday && (
          <p className="rounded-2xl border-2 border-dashed border-violet-300 p-3 text-lg font-bold text-violet-900">
            🚀 Try this today: {career.tryToday}
          </p>
        )}

        {isGoal && goal ? (
          <section className="animate-rise space-y-3">
            <h3 className="text-xl font-black text-violet-900">🎯 This is your goal. Here&apos;s your map</h3>
            <Roadmap stages={goal.roadmap} done={done} highlightFirst compact />
          </section>
        ) : (
          career.title && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="success"
                className="!px-4 !py-2 text-base"
                disabled={disabled}
                onClick={() => onGoal(career)}
              >
                {building ? "Drawing your map…" : goal ? "🎯 Switch my goal to this" : "🎯 Make this my goal"}
              </Button>
              <Button
                variant="secondary"
                className="!px-4 !py-2 text-base"
                disabled={disabled}
                onClick={() => onReply(`🗺️ Show me the complete roadmap to become: ${career.title}`)}
              >
                🗺️ Show the roadmap
              </Button>
              <Button
                variant="ghost"
                className="!px-4 !py-2 text-base"
                disabled={disabled}
                onClick={() => onReply(`🤔 ${career.title} isn't quite me. Show me something else.`)}
              >
                🤔 Not quite me
              </Button>
            </div>
          )
        )}
      </div>
    </article>
  );
}

function Tags({ title, items, className }: { title: string; items?: string[]; className: string }) {
  if (!items?.length) return null;
  return (
    <section>
      <h3 className="mb-2 text-lg font-black text-violet-900">{title}</h3>
      <ul className="flex flex-wrap gap-2">
        {items.map((item, i) => (
          <li key={i} className={`rounded-full px-3 py-1 text-base font-bold ${className}`}>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
