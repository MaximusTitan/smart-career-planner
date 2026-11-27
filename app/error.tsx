"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Ollie } from "@/components/Ollie";
import { Button, ButtonLink } from "@/components/ui";

/** Shown instead of a blank screen when something on a page breaks. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-center gap-4 py-8 text-center">
      <Ollie size={180} />
      <h1 className="text-4xl font-black text-violet-950">Oops! Ollie got tangled up 🪢</h1>
      <p className="text-xl font-bold text-slate-700">Something went wrong on this page. Let&apos;s try that again.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => retry()}>Try again 🔁</Button>
        <ButtonLink href="/" variant="secondary">
          Go home
        </ButtonLink>
      </div>
    </div>
  );
}
