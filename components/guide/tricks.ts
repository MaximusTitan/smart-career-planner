/** Things Ollie does for fun, when tapped or asked. */
export const TRICKS = ["dance", "spin", "flip", "jump"] as const;
export type Trick = { name: (typeof TRICKS)[number]; count: number };

const ASKED =
  /^(?:ollie[, ]+)?(?:can you |could you |please )?(dance|spin|flip|jump|fly|hoot)(?: for me| please| ollie)*$/;

/** The trick in something said aloud, such as "Ollie, dance for me". */
export function askedTrick(words: string): Trick["name"] | null {
  const asked = ASKED.exec(words)?.[1];
  if (!asked) return null;
  return asked === "fly" ? "flip" : asked === "hoot" ? "jump" : (asked as Trick["name"]);
}
