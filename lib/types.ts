import type { GuideTurn } from "./guide";

export type Fit = "great" | "good" | "maybe";

export type Stage = {
  grade: string;
  subjects: string;
  tryIt: string;
  mission: string;
};

export type Career = {
  id: string;
  title: string;
  emoji: string;
  tagline: string;
  whyFit: string;
  fit: Fit;
  day: string[];
  skills: string[];
  pay: number;
  demand: number;
  studyNow: string[];
  studyLater: string[];
  roadmap: Stage[];
};

export type Profile = {
  name: string;
  grade: number | null;
  subjects: string[];
  loves: string[];
  goodAt: string[];
  quiz: Record<number, string>;
  extra: string;
  /** A school subject the student typed themselves (the "Other" choice). */
  otherSubject?: string;
  /** Something to do the student typed themselves (the "Other" choice under "I love to"). */
  otherLove?: string;
  /** Something the student is good at that they typed themselves (the "Other" choice under "I'm good at"). */
  otherGoodAt?: string;
  /** Custom quiz answers typed under "Other", by question number. */
  quizOther?: Record<number, string>;
};

/** One exchange on the home screen: what the student said and what the bot answered. */
export type ChatTurn = {
  user: string;
  /** The student said this out loud, so the chat doesn't show it as text. */
  spoken?: boolean;
  bot?: Partial<GuideTurn>;
  /** The complete roadmap drawn for this turn, when the student asked for one. */
  plan?: Career;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** The two ways to use the app: the conversation engine, or the original quiz and steps. */
export type Version = "new" | "classic";

/** Extra details a student chooses to keep on their account. Ollie uses them, with age in place of the birthday. */
export type Account = { birthday: string; city: string; dream: string; about: string };

/** Everything one person's account remembers. Saved to Supabase. */
export type SavedState = {
  profile: Profile;
  careers: Career[];
  selectedId: string | null;
  compareIds: string[];
  savedIds: string[];
  doneMissions: string[];
  /** Fingerprint of the answers the careers were picked for, so stale jobs can be flagged. */
  careersFor?: string;
  account?: Account;
  /** Which version the student picked. Not set until they have chosen. */
  version?: Version;
  /** The home screen conversation, kept so the student can come back to it. */
  guide?: ChatTurn[];
  /** Goes up each time saved details are removed or changed, which starts Ollie's chat afresh. */
  forgotten?: number;
  /** The career the student chose to work toward. */
  goal?: Career;
  source: "ai" | "offline" | null;
};
