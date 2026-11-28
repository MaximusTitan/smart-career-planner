"use client";

import { parsePartialJson } from "ai";
import { useEffect, useRef, useState } from "react";
import { Ollie } from "@/components/Ollie";
import { Roadmap } from "@/components/Roadmap";
import { Button } from "@/components/ui";
import { authHeaders } from "@/lib/auth-headers";
import { askedLevel, asksForGame, LEVEL_IDS } from "@/lib/game-words";
import type { GuidePreview, GuideTurn } from "@/lib/guide";
import { ageFrom, GRADES, profileLabels } from "@/lib/options";
import { useStore } from "@/lib/store";
import type { Account, Career, ChatTurn as Turn, Profile } from "@/lib/types";
import { CareerGame } from "./CareerGame";
import { CareerShowcase } from "./CareerShowcase";
import { GoalBar } from "./GoalBar";
import { OllieStage } from "./OllieStage";
import { ModeBar } from "./ModeBar";
import { WritingSky } from "./WritingSky";
import type { Mood } from "./Owl";
import { hoot } from "./hoot";
import { askedTrick, TRICKS, type Trick } from "./tricks";
import { useBoostedMic } from "./useBoostedMic";
import { useCutIn } from "./useCutIn";
import { useVoice } from "./useVoice";

// What a student might say to pick, as a whole sentence, so "I want to write books" is still an answer.
const LEAD = "(?:i (?:want|would like|like) to |i'?ll |i will |let me |let'?s |i )?";
const SAYS_WRITE = new RegExp(`^${LEAD}(?:write|writing|type|typing)(?: please| it| now)?$`);
const SAYS_TALK = new RegExp(`^${LEAD}(?:talk|talking|speak|speaking)(?: please| to you| now)?$`);

const NUMBERS = "one two three four five six seven eight nine ten eleven twelve".split(" ");
const NTH = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth".split(" ");

// Dreams to tap on the empty writing page.
const IDEAS = [
  { emoji: "🧑‍🚀", name: "an Astronaut", colour: "from-violet-600 to-fuchsia-600" },
  { emoji: "🧑‍🍳", name: "a Chef", colour: "from-rose-600 to-pink-700" },
  { emoji: "🧑‍⚕️", name: "a Doctor", colour: "from-sky-700 to-cyan-700" },
  { emoji: "🎮", name: "a Game Maker", colour: "from-emerald-700 to-teal-700" },
  { emoji: "🧑‍✈️", name: "a Pilot", colour: "from-sky-700 to-indigo-700" },
  { emoji: "🧑‍🎨", name: "an Artist", colour: "from-fuchsia-700 to-purple-700" },
  { emoji: "🧑‍🔬", name: "a Scientist", colour: "from-teal-700 to-emerald-700" },
  { emoji: "⚽", name: "a Footballer", colour: "from-violet-700 to-sky-700" },
];

// Tap answers take turns with these colours.
const CHIP_COLOURS = ["bg-violet-100", "bg-sky-100", "bg-emerald-100", "bg-fuchsia-100"];

/** The grade in something said aloud, such as "I'm in grade seven" or "7th". */
function heardGrade(words: string) {
  for (const word of words.split(/[^a-z0-9]+/)) {
    const digits = /^(1[0-2]|[1-9])(st|nd|rd|th)?$/.exec(word);
    if (digits) return Number(digits[1]);
    const index = Math.max(NUMBERS.indexOf(word), NTH.indexOf(word));
    if (index >= 0) return index + 1;
  }
  return null;
}

/** Everything the student has saved that helps Ollie. The date of birth itself stays behind: only the age goes. */
function savedDetails(profile: Profile, account: Account | undefined, jobs: string[]) {
  return {
    age: ageFrom(account?.birthday),
    city: account?.city.trim().slice(0, 40) || undefined,
    dream: account?.dream.trim().slice(0, 60) || undefined,
    about: account?.about.trim().slice(0, 300) || undefined,
    likes: profileLabels(profile)
      .slice(0, 30)
      .map((l) => l.slice(0, 60)),
    jobs: jobs.slice(-20).map((j) => j.slice(0, 80)),
  };
}

/** What the bot needs to know about the goal to guide the next mission. */
function goalContext(goal: Career | undefined, done: string[]) {
  if (!goal) return undefined;
  const missions = goal.roadmap.map((s) => s.mission.slice(0, 200));
  return {
    title: goal.title.slice(0, 80),
    mission: missions.find((m) => !done.includes(m)) ?? null,
    done: missions.filter((m) => done.includes(m)).slice(0, 8),
  };
}

/**
 * The game a reply should show. The student's own words decide the level, so asking for harder
 * always gets harder, whatever the reply says.
 */
function gameFor(words: string, reply: Partial<GuideTurn>, earlier: Turn[], goal?: Career) {
  const last = [...earlier].reverse().find((t) => t.bot?.game)?.bot?.game;
  const level = askedLevel(words, last?.level);
  const wantsGame = asksForGame(words);
  const wantsChange = last && level && /\b(harder|hardest|easier|easiest|boring|bored|too (easy|hard))\b/i.test(words);
  const career = reply.game?.career || last?.career || reply.preview?.title || goal?.title;
  if (!career || !(reply.game || wantsGame || wantsChange)) return null;
  const replied = LEVEL_IDS.find((l) => l === reply.game?.level);
  return { career, level: level ?? replied ?? last?.level ?? "medium" };
}

/** Where the last finished sentence ends in a reply that is still being written, or 0 if none has. */
function sentenceEnd(text: string) {
  const ends = [...text.matchAll(/[.!?]+(?=\s)/g)];
  const last = ends[ends.length - 1];
  return last ? last.index + last[0].length : 0;
}

/** Keeps what the server needs to remember about each past turn. */
function forServer(turns: Turn[]) {
  return turns.slice(-60).map((t) => ({
    user: t.user,
    ...(t.bot && {
      bot: {
        say: (t.bot.say ?? "").slice(0, 600),
        steps: (t.bot.steps ?? []).slice(0, 5).map((s) => s.slice(0, 200)),
        question: (t.bot.question ?? "").slice(0, 300),
        options: (t.bot.options ?? []).slice(0, 4).map((o) => o.title.slice(0, 80)),
        preview: t.bot.preview?.title.slice(0, 80) ?? null,
        roadmap: t.plan?.title.slice(0, 80) ?? null,
        game: t.bot.game ? `${t.bot.game.career.slice(0, 80)} (${t.bot.game.level})` : null,
      },
    }),
  }));
}

export function Guide({
  endpoint = "/api/guide",
  goalEndpoint = "/api/goal",
  speakEndpoint,
  quizEndpoint,
}: {
  endpoint?: string;
  goalEndpoint?: string;
  speakEndpoint?: string;
  quizEndpoint?: string;
}) {
  const {
    profile,
    guide,
    goal,
    doneMissions,
    saveGuide,
    adoptGoal,
    toggleMission,
    updateProfile,
    select,
    chooseVersion,
    account,
    careers: matches,
    savedIds,
  } = useStore();
  // Mounts only once saved progress has loaded, so the earlier conversation is picked up here.
  const [turns, setTurns] = useState<Turn[]>(() => guide ?? []);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [input, setInput] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  // Holds what to do once the student says which grade they are in.
  const [needGrade, setNeedGrade] = useState<((grade: number) => void) | null>(null);
  const [building, setBuilding] = useState<string | null>(null);
  const [goalFailed, setGoalFailed] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  const locked = busy || building !== null;
  // A spoken conversation: after each answer Ollie listens again, until stopped or nothing is heard.
  const [talking, setTalking] = useState(false);
  const voice = useVoice(speakEndpoint, useBoostedMic(talking));
  // Until the student picks talking or writing, Ollie asks which they'd like.
  const [choosing, setChoosing] = useState(true);
  // Ollie alone fills the screen until the student chooses to type.
  const [writing, setWriting] = useState(false);
  // The same, readable by replies that arrive after the student switched to typing.
  const writingRef = useRef(false);
  // Set once the student tells Ollie something, so he moves aside to show his answer.
  const [told, setTold] = useState(false);
  const [trick, setTrick] = useState<Trick | null>(null);
  const perform = (name?: Trick["name"]) =>
    setTrick((t) => {
      const count = (t?.count ?? 0) + 1;
      return { name: name ?? TRICKS[count % TRICKS.length], count };
    });
  // Silent turns in a row. Ollie waits through a few before he stops listening.
  const misses = useRef(0);
  // He listened and caught nothing, perhaps because the voice was too soft to reach him.
  const [faint, setFaint] = useState(false);
  // Set while a game is on screen, so spoken answers go to it.
  const gameEars = useRef<((words: string) => boolean) | null>(null);
  // Something said while the last answer was still arriving, sent as soon as it has.
  const waitingWords = useRef<string | null>(null);

  // Bring the newest exchange to the top of the chat when it starts, and again when the reply is complete.
  useEffect(() => {
    if (latest.current) list.current?.scrollTo({ top: latest.current.offsetTop, behavior: "smooth" });
  }, [turns.length, busy, building]);

  function stopTalking() {
    setTalking(false);
    voice.stopListening();
    voice.quiet();
  }

  function startTalking() {
    if (voice.muted) voice.toggleMute();
    voice.quiet();
    voice.prime();
    setInput("");
    setFailed(false);
    setChoosing(false);
    setFaint(false);
    misses.current = 0;
    writingRef.current = false;
    setWriting(false);
    setTalking(true);
  }

  function startWriting() {
    stopTalking();
    setChoosing(false);
    writingRef.current = true;
    setWriting(true);
  }

  const firstName = profile.name ? ` ${profile.name}` : "";
  const greeting = turns.length
    ? `Hoo-hoo! Welcome back${firstName}. Do you want to talk or type?`
    : `Hoo-hoo! Hello${firstName}, I'm Ollie. What do you want to become? Do you want to talk or type?`;

  /** Says the opening question and listens for the answer. */
  function startAsking() {
    voice.stopListening();
    voice.speak(greeting);
    misses.current = 0;
    setChoosing(true);
    if (voice.canListen) setTalking(true);
  }

  // Ollie asks as soon as the screen opens, without waiting to be touched.
  const greetRef = useRef(() => {});
  useEffect(() => {
    greetRef.current = startAsking;
  });
  useEffect(() => {
    const timer = setTimeout(() => greetRef.current(), 600);
    return () => clearTimeout(timer);
  }, []);

  // Starting to type chooses typing, with no tap needed.
  const typeRef = useRef((key: string) => void key);
  useEffect(() => {
    typeRef.current = (key) => {
      startWriting();
      setInput(key);
    };
  });
  useEffect(() => {
    if (writing) return;
    const onKey = (e: KeyboardEvent) => {
      const onControl = (e.target as HTMLElement).closest("button, a, input, textarea, select");
      if (e.key.length !== 1 || e.key === " " || e.metaKey || e.ctrlKey || e.altKey || onControl) return;
      e.preventDefault();
      typeRef.current(e.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [writing]);

  function giveGrade(grade: number) {
    if (!needGrade) return;
    updateProfile({ grade });
    setNeedGrade(null);
    needGrade(grade);
  }

  /** Acts on something said aloud: picking talk or write, or an answer for the chat. */
  function hear(text: string) {
    misses.current = 0;
    setFaint(false);
    const words = text
      .trim()
      .toLowerCase()
      .replace(/[.!?,]+$/, "");
    const asked = askedTrick(words);
    if (asked) {
      // Just for fun, so no AI call is spent on it.
      perform(asked);
      hoot();
      voice.speak("Hoo-hoo! Watch me!");
    } else if (SAYS_WRITE.test(words)) {
      startWriting();
    } else if (!writingRef.current && !locked && gameEars.current?.(words)) {
      return;
    } else if (needGrade) {
      const grade = heardGrade(words);
      if (grade) giveGrade(grade);
      else voice.speak("Tell me your grade, from one to twelve.");
    } else if (choosing && SAYS_TALK.test(words)) {
      setChoosing(false);
      voice.speak(turns.length ? "Great, let's talk!" : "Great, let's talk! What do you want to become?");
    } else if (locked) {
      waitingWords.current = [waitingWords.current, text].filter(Boolean).join(" ");
    } else {
      send(text, { spoken: true });
    }
  }

  // Keeps the mic open during a spoken conversation, even while Ollie talks, so the student can cut in.
  const myTurn = talking && !voice.listening && !failed && (!locked || voice.speaking);
  // While Ollie talks, the sound of the student's voice stops him.
  useCutIn(talking && voice.speaking && !writing, voice.cutOff);

  const sendWaiting = useRef(() => {});
  useEffect(() => {
    sendWaiting.current = () => {
      const words = waitingWords.current;
      waitingWords.current = null;
      if (words) send(words, { spoken: true });
    };
  });
  useEffect(() => {
    if (locked) return;
    const timer = setTimeout(() => sendWaiting.current(), 0);
    return () => clearTimeout(timer);
  }, [locked]);

  // Listening often starts while a reply is still arriving, and ends later. The words must be handled
  // as things stand then, or they are held back as if Ollie were still busy.
  const hearRef = useRef(hear);
  const listenRef = useRef(() => {});
  useEffect(() => {
    hearRef.current = hear;
    listenRef.current = () =>
      voice.listen(
        (text) => hearRef.current(text),
        (broken) => {
          // A hard question can take a long think, so quiet doesn't count against a game.
          if (!broken && gameEars.current) return;
          misses.current += 1;
          setFaint(!broken);
          // Plenty of chances, for students who need time to think or to speak up.
          if (broken || misses.current >= 6) setTalking(false);
        },
      );
  });
  useEffect(() => {
    if (!myTurn) return;
    const timer = setTimeout(() => listenRef.current(), 400);
    return () => clearTimeout(timer);
  }, [myTurn]);

  /** Asks the bot to answer the last turn. "now" carries a goal or finished mission not yet in saved state. */
  async function ask(history: Turn[], now: { goal?: Career; done?: string[]; grade?: number } = {}) {
    setBusy(true);
    setFailed(false);
    setTurns(history);
    const withReply = (bot: Partial<GuideTurn>) => [...history.slice(0, -1), { ...history[history.length - 1], bot }];
    const answer = (bot: Partial<GuideTurn>) => setTurns(withReply(bot));
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({
          turns: forServer(history),
          name: profile.name.slice(0, 30),
          grade: now.grade ?? profile.grade,
          saved: savedDetails(
            profile,
            account,
            matches.filter((c) => savedIds.includes(c.id)).map((c) => c.title),
          ),
          goal: goalContext(now.goal ?? goal, now.done ?? doneMissions),
        }),
      });
      if (!res.ok || !res.body) throw new Error(`guide request failed: ${res.status}`);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = "";
      let bot: Partial<GuideTurn> = {};
      let spokeEarly = false;
      // How much of "say" Ollie has already been given to speak.
      let voiced = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += value;
        const partial = (await parsePartialJson(text)).value;
        if (partial && typeof partial === "object") {
          bot = partial as Partial<GuideTurn>;
          answer(bot);
          // Ollie starts on each sentence as soon as it is complete, not after the whole reply.
          if (bot.say && !writingRef.current) {
            const end = Object.keys(bot).length > 1 ? bot.say.length : sentenceEnd(bot.say);
            const part = bot.say.slice(voiced, end).trim();
            if (part) {
              voiced = end;
              if (spokeEarly) voice.more(part);
              else voice.speak(part);
              spokeEarly = true;
            }
          }
        }
      }
      if (!bot.question) throw new Error("guide reply was incomplete");
      bot = { ...bot, game: gameFor(history[history.length - 1].user, bot, history.slice(0, -1), now.goal ?? goal) };
      // Only finished turns are saved, so coming back never restores half an answer.
      const finished = withReply(bot);
      saveGuide(finished);
      const current = (now.goal ?? goal)?.title;
      const needsMap = Boolean(bot.roadmap || (bot.setGoal && bot.setGoal !== current));
      const grade = now.grade ?? profile.grade;
      // On the talking screen the job choices and the grade question have to be heard, not read.
      const aloud = !writingRef.current;
      const choices = aloud && bot.options?.length ? `${bot.options.map((o) => o.title).join(", ")}.` : "";
      const gradeQuestion = aloud && needsMap && grade === null ? "First, which grade are you in?" : "";
      if (!writingRef.current) {
        // A game does its own asking.
        const asking = bot.game ? "" : gradeQuestion || bot.question;
        const rest = [...(bot.steps ?? []), bot.game ? "" : choices, asking].filter(Boolean).join(" ");
        if (spokeEarly) voice.more(rest);
        else voice.speak([bot.say, rest].filter(Boolean).join(" "));
      }
      // The reply can ask the app to draw a roadmap, save a goal, or both.
      if (needsMap) {
        const index = finished.length - 1;
        withGrade(grade, (g) => void carryOut(finished, index, g));
      }
    } catch (error) {
      console.error(error);
      setTurns(history);
      setFailed(true);
      if (!writingRef.current) voice.speak("Oh no, I got tangled up. Tap me to try again.");
    } finally {
      setBusy(false);
    }
  }

  function send(text: string, now: { goal?: Career; done?: string[]; spoken?: boolean } = {}) {
    const user = text.trim().slice(0, 300);
    if (!user || locked) return;
    // Typing or tapping ends the spoken conversation.
    if (!now.spoken) setTalking(false);
    setChoosing(false);
    voice.stopListening();
    voice.quiet();
    voice.prime();
    setInput("");
    setPicked(null);
    setNeedGrade(null);
    setConfirmRestart(false);
    setTold(true);
    // A turn that never got an answer is replaced, so the history stays tidy.
    void ask([...turns.filter((t) => t.bot), { user, spoken: now.spoken }], now);
  }

  /** Roadmaps depend on the grade, so asks for it first if the app doesn't know it. */
  function withGrade(grade: number | null, run: (grade: number) => void) {
    if (grade === null) setNeedGrade(() => run);
    else run(grade);
  }

  /** Writes the complete roadmap for a career. Returns null if that fails. */
  async function draw(career: { title: string; emoji?: string; tagline?: string }, grade: number) {
    setBuilding(career.title);
    setGoalFailed(false);
    try {
      const res = await fetch(goalEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({
          title: career.title.slice(0, 80),
          emoji: (career.emoji ?? "🎯").slice(0, 16),
          tagline: (career.tagline ?? "").slice(0, 120),
          name: profile.name.slice(0, 30),
          grade,
        }),
      });
      if (!res.ok) throw new Error(`roadmap request failed: ${res.status}`);
      return ((await res.json()) as { goal: Career }).goal;
    } catch (error) {
      console.error(error);
      setGoalFailed(true);
      if (!writingRef.current) voice.speak("I couldn't draw that map. Tap the button to try again.");
      return null;
    } finally {
      setBuilding(null);
    }
  }

  /** Does what a reply asked for: shows the roadmap under that turn, saves the goal, or both. */
  async function carryOut(history: Turn[], index: number, grade: number) {
    const { roadmap, setGoal } = history[index]?.bot ?? {};
    const title = setGoal || roadmap;
    if (!title) return;
    const preview = history.find((t) => t.bot?.preview?.title === title)?.bot?.preview;
    const drawn = history.find((t) => t.plan?.title === title)?.plan ?? (goal?.title === title ? goal : undefined);
    const plan = drawn ?? (await draw({ ...preview, title }, grade));
    if (!plan) return;
    if (setGoal) adoptGoal(plan);
    if (roadmap) {
      const next = history.map((t, i) => (i === index ? { ...t, plan } : t));
      setTurns(next);
      saveGuide(next);
    }
  }

  /** Makes a career the goal (drawing its roadmap if needed) and lets the bot take it from there. */
  async function makeGoal(career: Partial<GuidePreview>, grade: number) {
    const { title } = career;
    if (!title || locked) return;
    const drawn = turns.find((t) => t.plan?.title === title)?.plan;
    const next = drawn ?? (await draw({ ...career, title }, grade));
    if (!next) return;
    adoptGoal(next);
    setTold(true);
    setTalking(false);
    voice.stopListening();
    setPicked(next.title);
    void ask([...turns.filter((t) => t.bot), { user: `🎯 I made ${next.title} my goal!` }], { goal: next, grade });
  }

  function chooseGoal(career: Partial<GuidePreview>) {
    withGrade(profile.grade, (grade) => void makeGoal(career, grade));
  }

  function finishMission(mission: string) {
    toggleMission(mission);
    send(`✅ I finished my mission: ${mission}`, { done: [...doneMissions, mission] });
  }

  /** Goes back to a career already shown: switches the side panel, or scrolls to it on narrow screens. */
  function revisit(title: string) {
    setPicked(title);
    list.current?.querySelector(`[data-career="${CSS.escape(title)}"]`)?.scrollIntoView({ behavior: "smooth" });
  }

  function restart() {
    // Two taps, because this clears the saved chat. The goal is kept.
    if (!confirmRestart) return setConfirmRestart(true);
    setConfirmRestart(false);
    saveGuide([]);
    setTalking(false);
    voice.stopListening();
    voice.quiet();
    setTurns([]);
    setTold(false);
    setPicked(null);
    setFailed(false);
    setInput("");
  }

  const form = (big: boolean) => (
    // A bright edge around the writing line
    <div className="w-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 p-1 shadow-lg transition focus-within:p-1.5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className={`flex w-full items-center gap-2 rounded-full bg-white ${big ? "p-2" : "p-1.5"}`}
      >
        <span aria-hidden className={`pl-3 ${big ? "text-3xl" : "text-2xl"}`}>
          ✏️
        </span>
        <input
          value={input}
          onChange={(e) => {
            // Writing was chosen simply by starting to type.
            if (talking) stopTalking();
            setChoosing(false);
            setInput(e.target.value);
          }}
          maxLength={300}
          autoFocus
          aria-label={big ? "What do you want to become?" : "Your answer"}
          placeholder={big ? "Type your dream here…" : "Or type your own answer…"}
          className={`min-w-0 flex-1 bg-transparent px-2 font-semibold focus:outline-none ${big ? "py-3 text-2xl" : "py-2 text-lg"}`}
        />
        <Button type="submit" disabled={locked || !input.trim()} aria-label="Send" className="!px-5 !py-2">
          🚀
        </Button>
      </form>
    </div>
  );

  const goalBar = goal && (
    <GoalBar
      goal={goal}
      done={doneMissions}
      disabled={locked}
      onOpen={() => select(goal.id)}
      onHelp={(mission) => send(`🙋 Help me with my mission: ${mission}`)}
      onFinish={finishMission}
    />
  );

  // Only the newest game is on screen, under the reply that started it.
  const gameTurn = turns.reduce((found, t, i) => (t.bot?.game && !(busy && i === turns.length - 1) ? i : found), -1);
  const gameCard = (i: number, spoken: boolean) => {
    const game = turns[i]?.bot?.game;
    return game ? (
      <CareerGame
        key={`${i} ${game.career}`}
        career={game.career}
        startLevel={game.level}
        grade={profile.grade}
        endpoint={quizEndpoint}
        voice={spoken ? { now: voice.speak, next: voice.more } : undefined}
        earsRef={spoken ? gameEars : undefined}
      />
    ) : null;
  };

  const mood: Mood = locked ? "thinking" : voice.speaking ? "speaking" : voice.listening ? "listening" : "idle";
  if (!writing) {
    const last = turns.length - 1;
    const reply = turns[last]?.bot;
    const stuck = failed || (!busy && turns.length > 0 && !reply);
    // Words appear only when the student has to do something.
    const idle = !talking && !voice.speaking && !locked;
    const hint = voice.blocked
      ? "👆 Tap to hear me"
      : !voice.canListen
        ? "⌨️ Start typing to talk to me"
        : (voice.problem ??
          (stuck
            ? "👆 Tap me to try again"
            : idle
              ? "👆 Tap me to talk"
              : faint && voice.listening
                ? "🔊 I can't hear you yet. Come closer to the microphone."
                : null));

    return (
      <OllieStage
        mood={mood}
        showing={told}
        turn={turns[last]}
        turnNumber={last}
        greeting={greeting}
        hint={hint}
        building={building}
        locked={locked}
        goal={goal}
        done={doneMissions}
        askGrade={needGrade ? giveGrade : null}
        onType={startWriting}
        game={gameTurn === last ? gameCard(last, true) : null}
        onInterrupt={() => {
          voice.cutOff();
          if (voice.canListen) setTalking(true);
        }}
        // Forgetting the choice brings back the question of which version to use.
        onSwitch={() => chooseVersion(undefined)}
        trick={trick}
        onTrick={() => perform()}
        onSay={(text) => {
          if (locked) return;
          send(text);
          // The answer is spoken, and the conversation carries on by voice.
          if (voice.canListen) setTalking(true);
        }}
        onRetry={() => withGrade(profile.grade, (grade) => void carryOut(turns, last, grade))}
        onGoal={(career) => {
          setTold(true);
          chooseGoal(career);
        }}
        onTap={() => {
          if (voice.blocked) startAsking();
          else if (stuck) {
            if (voice.canListen) setTalking(true);
            void ask(turns);
          } else if (!voice.canListen) startWriting();
          else if (voice.speaking) voice.quiet();
          else if (talking) stopTalking();
          else startTalking();
        }}
      />
    );
  }

  const modeBar = <ModeBar mode="write" onChange={startTalking} />;
  // The home screen uses more of a wide window than the other pages.
  const wide = "relative left-1/2 w-[min(80rem,calc(100vw-2rem))] -translate-x-1/2";

  if (turns.length === 0) {
    return (
      <>
        <WritingSky roomy />
        <div className={`${wide} flex min-h-[calc(100dvh-10.5rem)] flex-col gap-4 lg:flex-row`}>
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 py-4 text-center">
            {modeBar}
            {goalBar}
            <span
              aria-hidden
              className="grid size-24 animate-bounce place-items-center rounded-full border-4 border-white bg-gradient-to-br from-violet-300 via-fuchsia-200 to-sky-300 text-5xl shadow-xl"
            >
              📝
            </span>
            <h1 className="text-4xl font-black text-violet-950 sm:text-6xl">
              What do you want to{" "}
              <span className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-sky-600 bg-clip-text text-transparent">
                become?
              </span>
            </h1>
            {form(true)}
            <p className="rounded-full bg-white px-4 py-1 text-lg font-extrabold text-violet-900 shadow-sm">
              ✨ Or tap a dream
            </p>
            <ul className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
              {IDEAS.map((idea, i) => (
                <li key={idea.name} className="animate-rise" style={{ animationDelay: `${i * 0.06}s` }}>
                  <button
                    disabled={locked}
                    onClick={() => send(`${idea.emoji} I want to be ${idea.name}`)}
                    className={`group flex h-full w-full flex-col items-center gap-2 rounded-3xl border-4 border-white bg-gradient-to-br p-3 text-white shadow-lg transition hover:-translate-y-2 hover:rotate-2 focus-visible:outline-4 focus-visible:outline-sky-500 active:scale-95 ${idea.colour}`}
                  >
                    <span
                      aria-hidden
                      className="grid size-16 place-items-center rounded-full bg-white text-3xl transition duration-300 group-hover:scale-110"
                    >
                      {idea.emoji}
                    </span>
                    <span className="text-base font-black">{idea.name.replace(/^an? /, "")}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button
              onClick={() => send("I don't know yet")}
              className="rounded-full border-4 border-violet-200 bg-white px-6 py-2 text-lg font-black text-violet-800 shadow-md transition hover:scale-105 focus-visible:outline-4 focus-visible:outline-sky-500"
            >
              🤔 I don&apos;t know yet
            </button>
          </div>
        </div>
      </>
    );
  }

  // Every career shown so far, so the student can flip back and compare what each looks like.
  const careers = new Map<string, Partial<GuidePreview>>();
  for (const t of turns) if (t.bot?.preview?.title) careers.set(t.bot.preview.title, t.bot.preview);
  const titles = [...careers.keys()];
  const shownTitle = picked && careers.has(picked) ? picked : titles[titles.length - 1];
  const shown = shownTitle ? careers.get(shownTitle) : undefined;

  const showcase = (title: string | undefined) => ({
    disabled: locked,
    onReply: (text: string) => send(text),
    onGoal: chooseGoal,
    goal,
    done: doneMissions,
    building: building !== null && building === title,
  });

  return (
    <>
      <WritingSky roomy={!shown} />
      <div className={`${wide} flex h-[calc(100dvh-10.5rem)] min-h-96 flex-col gap-3 lg:flex-row lg:gap-6`}>
        <div
          className={`grid min-h-0 flex-1 grid-rows-1 gap-6 ${shown ? "lg:grid-cols-2" : "mx-auto w-full max-w-2xl"}`}
        >
          <section aria-label="Conversation" className="flex min-h-0 min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {modeBar}
              <button
                onClick={restart}
                disabled={locked}
                className="rounded-full border-2 border-violet-200 bg-white px-4 py-2 text-base font-extrabold text-violet-800 hover:bg-violet-100 disabled:opacity-50"
              >
                {confirmRestart ? "Tap again to clear this chat" : "↺ Start over"}
              </button>
            </div>

            {goalBar}

            {/* A bright frame around the conversation */}
            <div className="flex min-h-0 flex-1 flex-col rounded-[2rem] bg-gradient-to-br from-violet-500 via-fuchsia-500 to-sky-500 p-1.5 shadow-xl">
              <div
                ref={list}
                className="relative min-h-0 flex-1 space-y-5 overflow-y-auto rounded-[1.65rem] bg-gradient-to-b from-white to-sky-50 p-4"
              >
                {turns.map((t, i) => {
                  const last = i === turns.length - 1;
                  return (
                    <div key={i} ref={last ? latest : undefined} className="space-y-3">
                      <p className="animate-rise ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2 text-lg font-bold text-white shadow-md">
                        {t.spoken ? "🎤 Voice message" : t.user}
                      </p>
                      {(t.bot || (last && busy)) && (
                        <div className="animate-rise flex items-start gap-3" aria-live={last ? "polite" : undefined}>
                          <Ollie size={48} className={`shrink-0 ${last && busy ? "animate-bounce" : ""}`} />
                          <div className="min-w-0 flex-1 space-y-3">
                            {!t.bot?.say && (
                              <p className="w-fit animate-pulse rounded-full bg-sky-100 px-4 py-2 text-lg font-bold text-sky-900">
                                🪄 Ollie is thinking…
                              </p>
                            )}
                            {t.bot?.say && (
                              <p className="w-fit rounded-3xl rounded-tl-md border-2 border-violet-200 bg-white px-4 py-3 text-lg font-semibold text-slate-800 shadow-sm">
                                {t.bot.say}
                              </p>
                            )}

                            {(t.bot?.steps?.length ?? 0) > 0 && (
                              <ol className="space-y-2">
                                {t.bot!.steps!.map((step, j) => (
                                  <li key={j} className="animate-rise flex gap-3 rounded-2xl bg-violet-50 p-3">
                                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-orange-500 font-black text-white">
                                      {j + 1}
                                    </span>
                                    <span className="text-lg font-bold text-violet-950">{step}</span>
                                  </li>
                                ))}
                              </ol>
                            )}

                            {t.plan ? (
                              <section aria-label={`Roadmap to ${t.plan.title}`} className="animate-rise space-y-3">
                                <h3 className="text-2xl font-black text-violet-950">
                                  🗺️ Your roadmap: {t.plan.emoji} {t.plan.title}
                                </h3>
                                <Roadmap stages={t.plan.roadmap} done={doneMissions} highlightFirst compact />
                                {goal?.title === t.plan.title ? (
                                  <p className="text-lg font-black text-emerald-800">🎯 This is your goal</p>
                                ) : (
                                  <Button variant="success" disabled={locked} onClick={() => chooseGoal(t.plan!)}>
                                    🎯 Make this my goal
                                  </Button>
                                )}
                              </section>
                            ) : (
                              // Shown if drawing failed or was interrupted, so the roadmap can still be opened.
                              t.bot?.roadmap &&
                              !locked &&
                              !needGrade && (
                                <Button
                                  variant="secondary"
                                  onClick={() => withGrade(profile.grade, (grade) => void carryOut(turns, i, grade))}
                                >
                                  🗺️ Show my roadmap
                                </Button>
                              )
                            )}

                            {(t.bot?.options?.length ?? 0) > 0 && (
                              <ul className="grid gap-2">
                                {t.bot!.options!.map((o, j) => (
                                  <li key={j} className="animate-rise">
                                    <button
                                      disabled={locked || !o?.title}
                                      onClick={() =>
                                        careers.has(o.title) ? revisit(o.title) : send(`${o.emoji} Show me ${o.title}`)
                                      }
                                      className="flex w-full items-center gap-3 rounded-2xl border-2 border-violet-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-violet-500 hover:shadow-md focus-visible:outline-4 focus-visible:outline-sky-400 disabled:pointer-events-none"
                                    >
                                      <span aria-hidden className="text-4xl">
                                        {o?.emoji}
                                      </span>
                                      <span className="min-w-0 flex-1">
                                        <span className="block text-xl font-black text-violet-900">{o?.title}</span>
                                        <span className="block text-base font-semibold text-slate-600">{o?.hook}</span>
                                        {/* A glimpse of what the job looks like, before the student even taps it. */}
                                        <span className="mt-2 flex flex-wrap gap-1.5">
                                          {o?.glimpse?.map((g, k) => (
                                            <span
                                              key={k}
                                              className="animate-rise rounded-full bg-violet-50 px-2.5 py-0.5 text-sm font-bold text-violet-800"
                                            >
                                              {g}
                                            </span>
                                          ))}
                                        </span>
                                      </span>
                                      <span aria-hidden className="text-xl font-black text-violet-600">
                                        →
                                      </span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}

                            {t.bot?.question && !t.bot.game && (
                              <p className="text-xl font-black text-violet-950">{t.bot.question}</p>
                            )}

                            {last && !locked && (
                              <div className="flex flex-wrap gap-2">
                                {t.bot?.choices?.map((c, j) => (
                                  <button
                                    key={c}
                                    onClick={() => send(c)}
                                    className={`animate-rise rounded-full border-4 border-white px-4 py-2 text-lg font-extrabold text-violet-950 shadow-md transition hover:-translate-y-1 hover:bg-violet-600 hover:text-white active:scale-95 focus-visible:outline-4 focus-visible:outline-sky-400 ${CHIP_COLOURS[j % CHIP_COLOURS.length]}`}
                                  >
                                    {c}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Across the whole chat, so the answers have room on small screens. */}
                      {i === gameTurn && gameCard(i, false)}

                      {/* On narrow screens the career appears right in the conversation. */}
                      {t.bot?.preview?.title && (
                        <div data-career={t.bot.preview.title} className="lg:hidden">
                          <CareerShowcase career={t.bot.preview} {...showcase(t.bot.preview.title)} />
                        </div>
                      )}
                    </div>
                  );
                })}

                {(failed || (!busy && !turns[turns.length - 1].bot)) && (
                  <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-red-100 p-3">
                    <p className="text-lg font-bold text-red-800">Ollie got tangled up.</p>
                    <Button className="!px-4 !py-1 text-base" onClick={() => void ask(turns)}>
                      Try again
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {needGrade && (
              <div className="animate-rise space-y-2 rounded-3xl border-2 border-violet-300 bg-white p-3">
                <p className="text-lg font-black text-violet-950">Which grade are you in? Your map starts there.</p>
                <div className="flex flex-wrap gap-2">
                  {GRADES.map((g) => (
                    <button
                      key={g}
                      aria-label={`Grade ${g}`}
                      onClick={() => {
                        updateProfile({ grade: g });
                        setNeedGrade(null);
                        needGrade(g);
                      }}
                      className="size-10 rounded-full border-2 border-violet-300 text-lg font-black text-violet-800 hover:bg-violet-600 hover:text-white"
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {building && (
              <p role="status" className="animate-rise text-center text-lg font-black text-violet-900">
                🗺️ Ollie is drawing your map to {building}…
              </p>
            )}
            {goalFailed && (
              <p role="alert" className="rounded-2xl bg-red-100 p-3 text-lg font-bold text-red-800">
                Ollie couldn&apos;t draw that map. Tap the button to try again.
              </p>
            )}

            {form(false)}
          </section>

          {shown && (
            <aside aria-label="What this career looks like" className="hidden min-h-0 flex-col gap-3 lg:flex">
              {titles.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {titles.map((title) => (
                    <button
                      key={title}
                      aria-pressed={title === shownTitle}
                      onClick={() => setPicked(title)}
                      className={`rounded-full px-3 py-1 text-base font-extrabold ${
                        title === shownTitle
                          ? "bg-violet-600 text-white"
                          : "bg-violet-100 text-violet-800 hover:bg-violet-200"
                      }`}
                    >
                      {careers.get(title)?.emoji} {title}
                    </button>
                  ))}
                </div>
              )}
              <div className="min-h-0 flex-1 overflow-y-auto rounded-3xl">
                <CareerShowcase key={shownTitle} career={shown} {...showcase(shownTitle)} />
              </div>
            </aside>
          )}
        </div>
      </div>
    </>
  );
}
