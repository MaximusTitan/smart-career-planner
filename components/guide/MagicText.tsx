"use client";

import { useEffect, useState } from "react";

/** Words that write themselves, with a sparkle at the tip of Ollie's magic pen. */
export function MagicText({ text, className = "" }: { text: string; className?: string }) {
  const [count, setCount] = useState(0);
  const writing = count < text.length;

  useEffect(() => {
    if (count >= text.length) return;
    const timer = setTimeout(() => setCount((c) => c + 2), 35);
    return () => clearTimeout(timer);
  }, [count, text]);

  return (
    <p className={className}>
      {/* Screen readers get the whole sentence at once. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        <span className="magic-ink">{text.slice(0, count)}</span>
        {writing && <span className="inline-block animate-pulse">✨</span>}
        {/* Holds the space, so nothing below jumps while the words appear. */}
        <span className="invisible">{text.slice(count)}</span>
      </span>
    </p>
  );
}
