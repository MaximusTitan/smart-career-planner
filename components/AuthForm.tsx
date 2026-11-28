"use client";

import { useId, useLayoutEffect, useState, type ComponentProps } from "react";

export function Field({
  label,
  hint,
  icon,
  type,
  ...props
}: ComponentProps<"input"> & { label: string; hint?: string; icon?: string }) {
  const id = useId();
  // Younger students can check what they typed.
  const [shown, setShown] = useState(false);
  const password = type === "password";
  // Leaving the page hides the password again.
  useLayoutEffect(() => () => setShown(false), []);

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-lg font-extrabold text-violet-900">
        {label}
      </label>
      <div className="flex items-center gap-2 rounded-2xl border-2 border-violet-200 bg-white px-4 transition focus-within:border-violet-500 focus-within:shadow-md">
        {icon && (
          <span aria-hidden className="text-2xl">
            {icon}
          </span>
        )}
        <input
          {...props}
          id={id}
          type={password && shown ? "text" : type}
          aria-describedby={hint ? `${id}hint` : undefined}
          className="w-full min-w-0 bg-transparent py-3 text-xl focus:outline-none"
        />
        {password && (
          <button
            type="button"
            onClick={() => setShown(!shown)}
            aria-pressed={shown}
            className="shrink-0 rounded-full bg-violet-100 px-3 py-1 text-sm font-extrabold text-violet-800 hover:bg-violet-200"
          >
            {shown ? "🙈 Hide" : "👀 Show"}
            <span className="sr-only"> password</span>
          </button>
        )}
      </div>
      {hint && (
        <span id={`${id}hint`} className="block text-base font-semibold text-slate-600">
          {hint}
        </span>
      )}
    </div>
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-2xl bg-red-100 p-3 text-lg font-bold text-red-800">
      {children}
    </p>
  );
}

export function AccountsOff() {
  return (
    <p className="rounded-2xl bg-sky-100 p-4 text-lg font-bold text-sky-950">
      Accounts aren&apos;t switched on yet, so nobody can sign in. Ask whoever set up the app to add the Supabase keys.
    </p>
  );
}
