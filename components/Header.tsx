"use client";

import { Fragment, Suspense, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";

const STEPS = [
  { href: "/about", label: "About me", emoji: "🎒" },
  { href: "/quiz", label: "Quiz", emoji: "🧩" },
  { href: "/jobs", label: "Jobs", emoji: "✨" },
  { href: "/detail", label: "Detail", emoji: "🔍" },
  { href: "/map", label: "Map", emoji: "🗺️" },
  { href: "/compare", label: "Compare", emoji: "⚖️" },
  { href: "/plan", label: "My plan", emoji: "🏆" },
];

const SAVED = { href: "/saved", label: "Saved", emoji: "⚡" };

export function Header() {
  return (
    <header className="px-2 pt-2 sm:px-4">
      <div className="mx-auto max-w-6xl rounded-[2rem] border-4 border-white bg-gradient-to-r from-violet-200 via-sky-100 to-emerald-200 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-1 px-2 py-2 sm:gap-2 sm:px-5">
          <Link
            href="/"
            aria-label="Smart Career Planner home"
            className="rounded-full bg-white px-2.5 py-1.5 sm:px-4 shadow-md transition hover:-rotate-2 hover:scale-105"
          >
            <Image
              src="/logo.png"
              alt="Smart Career Planner"
              width={1014}
              height={239}
              priority
              className="h-7 w-auto sm:h-10"
            />
          </Link>
          <AccountMenu />
        </div>
        {/* usePathname needs the URL, so it streams in behind Suspense */}
        <Suspense fallback={null}>
          <StepNav />
        </Suspense>
      </div>
    </header>
  );
}

/** The steps, drawn as stepping stones along a winding path. */
function StepNav() {
  const pathname = usePathname();
  const { status } = useAuth();
  // The steps are only for someone who is signed in. The home screen stays blank: the bot leads there.
  if (status !== "user" || pathname === "/") return null;
  const current = STEPS.findIndex((s) => s.href === pathname);

  return (
    <nav
      aria-label="Steps"
      className="flex items-start overflow-x-auto border-t-4 border-white/70 px-3 pt-2 pb-4 sm:justify-center"
    >
      {[...STEPS, SAVED].map((s, i) => {
        const saved = s.href === SAVED.href;
        const active = s.href === pathname;
        const passed = !saved && i < current;
        // Every other stone sits lower, so the path winds.
        const low = i % 2 === 1 ? "translate-y-3" : "";
        return (
          <Fragment key={s.href}>
            {i > 0 && (
              <span
                aria-hidden
                className={`mt-6 w-5 shrink-0 border-t-4 border-dotted sm:w-8 ${i % 2 === 1 ? "rotate-12" : "-rotate-12"} ${
                  !saved && i <= current ? "border-emerald-600" : "border-violet-400"
                }`}
              />
            )}
            <Link
              href={s.href}
              aria-current={active ? (saved ? "page" : "step") : undefined}
              className={`group flex shrink-0 flex-col items-center gap-1 focus-visible:outline-none ${low}`}
            >
              <span
                aria-hidden
                className={`grid size-12 place-items-center rounded-full border-4 text-2xl shadow-md transition group-hover:scale-125 group-hover:rotate-12 group-focus-visible:border-sky-500 ${
                  active
                    ? "animate-bounce border-white bg-violet-600 ring-4 ring-violet-300"
                    : passed
                      ? "border-white bg-emerald-300"
                      : "border-white bg-white"
                }`}
              >
                {passed ? "✅" : s.emoji}
              </span>
              <span
                className={`rounded-full px-2 text-sm font-extrabold whitespace-nowrap ${
                  active ? "bg-violet-600 text-white" : "bg-white/80 text-violet-900"
                }`}
              >
                {s.label}
              </span>
            </Link>
          </Fragment>
        );
      })}
    </nav>
  );
}

/** A round button with its name underneath, for the corner of the top bar. */
const bubble = "group flex min-w-14 flex-col items-center gap-0.5 px-1 focus-visible:outline-none sm:min-w-20";

function Bubble({ colour, label, children }: { colour: string; label: string; children: ReactNode }) {
  return (
    <>
      <span
        aria-hidden
        className={`grid size-9 place-items-center rounded-full border-4 border-white bg-gradient-to-br text-base sm:size-12 sm:text-xl font-black text-white shadow-lg transition group-hover:-translate-y-1 group-hover:rotate-12 group-hover:scale-110 group-focus-visible:ring-4 group-focus-visible:ring-sky-500 ${colour}`}
      >
        {children}
      </span>
      <span className="text-[11px] font-extrabold whitespace-nowrap text-violet-950 sm:text-sm">{label}</span>
    </>
  );
}

function AccountMenu() {
  const router = useRouter();
  const { status, available, user, signOut } = useAuth();
  const { version, chooseVersion, profile } = useStore();

  if (!available || status === "loading") return null;

  if (user) {
    const name = profile.name || user.name;
    return (
      <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
        <span className="animate-float mr-2 hidden rounded-3xl rounded-br-md bg-white px-4 py-2 text-base font-extrabold text-violet-900 shadow-md md:inline">
          Hi {name || "there"}! 👋
        </span>
        <Link href="/account" className={bubble}>
          <Bubble colour="from-violet-500 to-fuchsia-600" label="My Account">
            {name ? name.trim().charAt(0).toUpperCase() : "👤"}
          </Bubble>
        </Link>
        {version && (
          <button
            onClick={() => {
              chooseVersion(undefined);
              router.push("/");
            }}
            className={bubble}
          >
            <Bubble colour="from-sky-500 to-cyan-600" label="Switch version">
              ⇄
            </Bubble>
          </button>
        )}
        <button
          onClick={async () => {
            await signOut();
            // A full reload empties every page kept in memory, so nothing is left for the next person.
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/login");
          }}
          className={bubble}
        >
          <Bubble colour="from-rose-500 to-pink-600" label="Sign out">
            🚪
          </Bubble>
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <Link href="/login" className={bubble}>
        <Bubble colour="from-sky-500 to-cyan-600" label="Sign in">
          🔑
        </Bubble>
      </Link>
      <Link href="/signup" className={bubble}>
        <Bubble colour="from-violet-500 to-fuchsia-600" label="Sign up">
          🌟
        </Bubble>
      </Link>
    </div>
  );
}
