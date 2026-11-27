/**
 * Telling a student apart from Ollie's own voice. While Ollie talks, the microphone also hears
 * him, so only words he isn't saying count as the student cutting in.
 */

// Saying one of these is enough to stop him.
const STOPPERS = new Set(["stop", "wait", "ollie", "hey", "pause", "hold", "excuse"]);

const plain = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");

/**
 * Looks at what was heard while Ollie was saying `ollie`. Returns where the student's own words
 * start, or null if it is only Ollie being heard.
 */
export function cutInAt(heard: string[], ollie: string): number | null {
  const his = new Set(ollie.split(/\s+/).map(plain));
  const theirs = heard.map((word) => Boolean(plain(word)) && !his.has(plain(word)));
  const stopper = heard.findIndex((word, i) => theirs[i] && STOPPERS.has(plain(word)));
  // Two unfamiliar words, so one misheard word of Ollie's doesn't silence him.
  if (stopper < 0 && theirs.filter(Boolean).length < 2) return null;
  const first = theirs.indexOf(true);
  return stopper >= 0 ? Math.min(first, stopper) : first;
}

/** True if the student only asked Ollie to stop, with nothing to answer. */
export const onlyStopping = (words: string[]) =>
  words.every((word) => STOPPERS.has(plain(word)) || plain(word) === "on");
