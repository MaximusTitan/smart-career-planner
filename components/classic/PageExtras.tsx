"use client";

import { usePathname } from "next/navigation";
import { StandingOllie } from "@/components/guide/Owl";
import { useAuth } from "@/lib/auth";
import { CLASSIC_PAGES } from "./pages";

// Where the stickers float: down the empty edges, clear of the page itself.
const SPOTS = [
  "left-[3%] top-[30%]",
  "right-[4%] top-[34%]",
  "left-[6%] top-[54%]",
  "right-[7%] top-[58%]",
  "left-[3%] top-[78%]",
  "right-[3%] top-[82%]",
];

/** Fills out a classic page: floating stickers at the sides, and Ollie with a few things to try below. */
export function PageExtras() {
  const pathname = usePathname();
  const { status } = useAuth();
  const page = CLASSIC_PAGES[pathname];
  if (status !== "user" || !page) return null;

  return (
    <>
      <div aria-hidden className="no-print pointer-events-none fixed inset-0 -z-10">
        {page.stickers.map((sticker, i) => (
          <span
            key={`${pathname}${i}`}
            className={`animate-float absolute hidden text-5xl opacity-70 xl:block ${SPOTS[i]}`}
            style={{ animationDelay: `${i * -0.9}s` }}
          >
            {sticker}
          </span>
        ))}
      </div>

      <aside
        key={pathname}
        aria-label="More to explore"
        className="no-print mx-auto w-full max-w-5xl space-y-4 px-4 pb-4"
      >
        <div className="flex items-center justify-center gap-3">
          <StandingOllie mood="idle" className="h-32 w-auto shrink-0" />
          <p className="animate-rise rounded-3xl rounded-bl-md border-2 border-violet-200 bg-white px-5 py-3 text-lg font-extrabold text-violet-900 shadow-sm">
            {page.says}
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-3">
          {page.extras.map((e) => (
            <li key={e.title} className="animate-rise rounded-3xl border-2 border-violet-100 bg-white p-5 shadow-sm">
              <span aria-hidden className="text-4xl">
                {e.emoji}
              </span>
              <h2 className="mt-2 text-xl font-black text-violet-900">{e.title}</h2>
              <p className="text-base font-semibold text-slate-600">{e.text}</p>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
