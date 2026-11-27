"use client";

import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";

const STEPS = [
  { href: "/about", label: "About me" },
  { href: "/quiz", label: "Quiz" },
  { href: "/jobs", label: "Jobs" },
  { href: "/detail", label: "Detail" },
  { href: "/map", label: "Map" },
  { href: "/compare", label: "Compare" },
  { href: "/plan", label: "My plan" },
];

const SAVED = { href: "/saved", label: "⚡ Saved plans" };

const linkStyle = "rounded-full px-3 py-1 font-bold text-violet-700 hover:bg-violet-100";

export function Header() {
  return (
    <header className="border-b-2 border-violet-100 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="Smart Career Planner home">
          <Image
            src="/logo.png"
            alt="Smart Career Planner"
            width={1014}
            height={239}
            priority
            className="h-11 w-auto"
          />
        </Link>
        <AccountMenu />
      </div>
      {/* usePathname needs the URL, so it streams in behind Suspense */}
      <Suspense fallback={null}>
        <StepNav />
      </Suspense>
    </header>
  );
}

function StepNav() {
  const pathname = usePathname();
  const { status } = useAuth();
  // The steps are only for someone who is signed in. The home screen stays blank: the bot leads there.
  if (status !== "user" || pathname === "/") return null;
  const current = STEPS.findIndex((s) => s.href === pathname);

  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-3 py-1 ${active ? "bg-violet-600 text-white" : "text-violet-700 hover:bg-violet-100"}`;

  return (
    <div className="border-t-2 border-violet-100 bg-violet-50/70">
      <nav
        aria-label="Steps"
        className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 text-sm font-bold sm:justify-center"
      >
        {STEPS.map((s, i) => (
          <Link
            key={s.href}
            href={s.href}
            aria-current={i === current ? "step" : undefined}
            className={pill(i === current)}
          >
            {i + 1}. {s.label}
          </Link>
        ))}
        <Link
          href={SAVED.href}
          aria-current={pathname === SAVED.href ? "page" : undefined}
          className={pill(pathname === SAVED.href)}
        >
          {SAVED.label}
        </Link>
      </nav>
    </div>
  );
}

function AccountMenu() {
  const router = useRouter();
  const { status, available, user, signOut } = useAuth();
  const { version, chooseVersion, profile } = useStore();

  if (!available || status === "loading") return null;

  if (user) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2 text-base">
        <span className="hidden font-extrabold text-violet-900 sm:inline">
          Hi {profile.name || user.name || "there"}! 👋
        </span>
        {version && (
          <button
            onClick={() => {
              chooseVersion(undefined);
              router.push("/");
            }}
            className={linkStyle}
          >
            ⇄ Switch version
          </button>
        )}
        <Link href="/account" className={linkStyle}>
          👤 My Account
        </Link>
        <button
          onClick={async () => {
            await signOut();
            router.push("/login");
          }}
          className={linkStyle}
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 text-base">
      <Link href="/login" className={linkStyle}>
        Sign in
      </Link>
      <Link
        href="/signup"
        className="rounded-full bg-orange-500 px-4 py-1 font-extrabold text-white hover:bg-orange-400"
      >
        Sign up
      </Link>
    </div>
  );
}
