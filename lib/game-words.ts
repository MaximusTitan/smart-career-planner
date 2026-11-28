/** What career games share between the screen and the server: levels, spoken words and cheering up. */

export const LEVELS = [
  { id: "easiest", label: "Easiest", emoji: "🌱" },
  { id: "easy", label: "Easy", emoji: "🙂" },
  { id: "medium", label: "Medium", emoji: "⚡" },
  { id: "hard", label: "Hard", emoji: "🔥" },
  { id: "hardest", label: "Hardest", emoji: "🏆" },
] as const;

export type Level = (typeof LEVELS)[number]["id"];

export const LEVEL_IDS = LEVELS.map((l) => l.id) as [Level, ...Level[]];

export type Question = { question: string; options: string[]; answer: number; why: string };

/** One level up or down, staying within the five. */
export function stepLevel(level: Level, by: 1 | -1): Level {
  const at = LEVEL_IDS.indexOf(level) + by;
  return LEVEL_IDS[Math.min(LEVEL_IDS.length - 1, Math.max(0, at))];
}

/**
 * The level a student asked for in their own words, or null if they didn't say. "Harder" and
 * "easier" move one step from the level they are on.
 */
export function askedLevel(words: string, current: Level = "medium"): Level | null {
  const text = words.toLowerCase();
  const has = (pattern: RegExp) => pattern.test(text);
  if (has(/\btoo (easy|simple)\b|\bboring\b|\bbored\b/)) return stepLevel(current, 1);
  if (has(/\btoo (hard|difficult|tough)\b/)) return stepLevel(current, -1);
  if (has(/\b(hardest|toughest|expert)\b|\bmost difficult\b|\b(very|super|really|extremely) (hard|difficult|tough)\b/))
    return "hardest";
  if (has(/\b(easiest|simplest)\b|\b(very|super|really) (easy|simple)\b/)) return "easiest";
  if (has(/\b(harder|tougher)\b|\bmore (difficult|challenging)\b/)) return stepLevel(current, 1);
  if (has(/\b(easier|simpler)\b|\bless (difficult|hard)\b/)) return stepLevel(current, -1);
  if (has(/\b(hard|difficult|tough|challenging)\b/)) return "hard";
  if (has(/\b(easy|simple)\b/)) return "easy";
  if (has(/\b(medium|normal)\b/)) return "medium";
  return null;
}

/** True for a request to play, and not just talk of games, such as "I love video games". */
export function asksForGame(words: string) {
  const text = words.toLowerCase();
  return (
    /\b(play|give|start|try|want|show|make|do|another|more)\b[^.?!]*\b(quiz|quizzes|puzzles?)\b/.test(text) ||
    /\b(give|start|another|more|can we play|let'?s play|play (a|an|the|some))\b[^.?!]*\bgames?\b/.test(text) ||
    /\b(quiz|test) me\b/.test(text)
  );
}

// How a spoken letter or number may be written down.
const SPOKEN = [
  ["a", "ay", "aye", "eh", "one", "1", "first"],
  ["b", "bee", "be", "bi", "bea", "two", "to", "2", "second"],
  ["c", "see", "sea", "si", "cee", "three", "3", "third"],
  ["d", "dee", "di", "de", "four", "for", "4", "fourth"],
];

const tidy = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Which choice a student said aloud: its letter, its number or its words. Null if none clearly. */
export function spokenChoice(words: string, options: string[]) {
  const said = tidy(words);
  const short = said.replace(/^(?:(?:i think|it s|it is|maybe|option|answer|number|letter|the) )+/, "");
  const picked = short.replace(/ (?:one|option|answer)$/, "");
  const byName = SPOKEN.findIndex((names) => names.includes(picked));
  if (byName >= 0 && byName < options.length) return byName;
  const matches = options
    .map((option, i) => ({ i, option: tidy(option) }))
    .filter(({ option }) => said === option || (said.length > 3 && option.includes(said)) || said.includes(option));
  return matches.length === 1 ? matches[0].i : null;
}

/** Said after a wrong answer, so trying always feels good. Each story is true. */
export const CHEERS = [
  "Thomas Edison's team tested thousands of materials to find a good one for the light bulb. Every miss taught them something!",
  "Michael Jordan didn't make his school's top basketball team at first. He kept practising and became a legend!",
  "Many publishers said no to the first Harry Potter book before one said yes. J. K. Rowling kept going!",
  "Dr A. P. J. Abdul Kalam missed out on becoming an air force pilot, then became a great scientist and President of India!",
  "Sachin Tendulkar scored zero in his first one-day international, and went on to score thousands of runs!",
  "James Dyson built more than five thousand test models before his vacuum cleaner worked!",
  "Scientists get things wrong all the time. That is how they find out what is right!",
  "You were brave enough to try, and your brain just learnt something new!",
];
