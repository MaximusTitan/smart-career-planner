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

const BUBBLES = ["bg-violet-200", "bg-sky-200", "bg-emerald-200", "bg-rose-200", "bg-fuchsia-200", "bg-cyan-200"];

// Deep enough for white words to stay easy to read.
const CARDS = ["from-violet-600 to-fuchsia-700", "from-sky-700 to-cyan-800", "from-emerald-700 to-teal-800"];

/** Fills out a classic page: floating stickers at the sides, and Ollie with a few things to try below. */
export function PageExtras() {
  const pathname = usePathname();
  const { status } = useAuth();
  const page = CLASSIC_PAGES[pathname];
  if (status !== "user" || !page) return null;

  return (
    <>
      <div
        aria-hidden
        className={`no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br ${page.sky}`}
      >
        <span
          className={`animate-float absolute -top-24 -left-24 size-96 rounded-full opacity-50 blur-3xl ${page.blobs[0]}`}
        />
        <span
          className={`animate-float absolute -right-24 -bottom-24 size-[28rem] rounded-full opacity-50 blur-3xl ${page.blobs[1]}`}
          style={{ animationDelay: "-2.5s" }}
        />
        {page.stickers.map((sticker, i) => (
          <span
            key={`${pathname}${i}`}
            className={`animate-float absolute hidden size-20 place-items-center rounded-full border-4 border-white text-4xl shadow-lg xl:grid ${BUBBLES[i % BUBBLES.length]} ${SPOTS[i]}`}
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
          {page.extras.map((e, i) => (
            <li
              key={e.title}
              className={`animate-rise rounded-3xl bg-gradient-to-br p-5 text-white shadow-lg transition hover:-translate-y-2 hover:rotate-1 ${CARDS[i % CARDS.length]}`}
              style={{ animationDelay: `${i * 0.15}s` }}
            >
              <span aria-hidden className="grid size-16 place-items-center rounded-full bg-white/90 text-4xl">
                {e.emoji}
              </span>
              <h2 className="mt-3 text-xl font-black">{e.title}</h2>
              <p className="text-base font-bold">{e.text}</p>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
