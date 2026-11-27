"use client";

import { parsePartialJson } from "ai";
import { useEffect, useRef, useState } from "react";
import { Ollie } from "@/components/Ollie";
import { Roadmap } from "@/components/Roadmap";
import { Button } from "@/components/ui";
import { authHeaders } from "@/lib/auth-headers";
import type { GuidePreview, GuideTurn } from "@/lib/guide";
import { GRADES } from "@/lib/options";
import { useStore } from "@/lib/store";
import type { Career, ChatTurn as Turn } from "@/lib/types";
import { CareerShowcase } from "./CareerShowcase";
import { GoalBar } from "./GoalBar";
import { OlliePanel, type Mood } from "./OlliePanel";
import { useVoice } from "./useVoice";

// What a student might say to pick, as a whole sentence, so "I want to write books" is still an answer.
const LEAD = "(?:i (?:want|would like|like) to |i'?ll |i will |let me |let'?s |i )?";
const SAYS_WRITE = new RegExp(`^${LEAD}(?:write|writing|type|typing)(?: please| it| now)?$`);
const SAYS_TALK = new RegExp(`^${LEAD}(?:talk|talking|speak|speaking)(?: please| to you| now)?$`);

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
      },
    }),
  }));
}

export function Guide({
  endpoint = "/api/guide",
  goalEndpoint = "/api/goal",
}: {
  endpoint?: string;
  goalEndpoint?: string;
}) {
  const { profile, guide, goal, doneMissions, saveGuide, adoptGoal, toggleMission, updateProfile, select } = useStore();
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
  const voice = useVoice();
  // A spoken conversation: after each answer Ollie listens again, until stopped or nothing is heard.
  const [talking, setTalking] = useState(false);
  // Until the student picks talking or writing, Ollie asks which they'd like.
  const [choosing, setChoosing] = useState(true);
  // The text box stays out of sight until the student chooses to write.
  const [writing, setWriting] = useState(false);
  // Silent turns in a row. Ollie waits through a few before he stops listening.
  const misses = useRef(0);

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
    misses.current = 0;
    setWriting(false);
    setTalking(true);
  }

  function startWriting() {
    stopTalking();
    setChoosing(false);
    setWriting(true);
  }

  const firstName = profile.name ? ` ${profile.name}` : "";
  const greeting = turns.length
    ? `Welcome back${firstName}! Do you want to talk or write?`
    : `Hi${firstName}! What do you want to become? Do you want to talk or write?`;

  // Ollie asks as soon as the screen opens, then listens for the answer, without waiting to be touched.
  const greetRef = useRef(() => {});
  useEffect(() => {
    greetRef.current = () => {
      voice.speak(greeting);
      if (voice.canListen && !voice.muted) setTalking(true);
    };
  });
  // Starting to type chooses writing, with no tap needed.
  const typeRef = useRef((key: string) => void key);
  useEffect(() => {
    typeRef.current = (key) => {
      startWriting();
      setInput(key);
    };
  });
  const showBox = writing || !voice.canListen;
  useEffect(() => {
    if (showBox) return;
    const onKey = (e: KeyboardEvent) => {
      const onControl = (e.target as HTMLElement).closest("button, a, input, textarea, select");
      if (e.key.length !== 1 || e.key === " " || e.metaKey || e.ctrlKey || e.altKey || onControl) return;
      e.preventDefault();
      typeRef.current(e.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showBox]);

  // If the browser held the sound back, say it again at the first touch or key press.
  const sayAgain = useRef(() => {});
  useEffect(() => {
    sayAgain.current = () => voice.speak(greeting);
  });
  useEffect(() => {
    if (!voice.blocked || !choosing) return;
    const again = () => sayAgain.current();
    window.addEventListener("pointerdown", again, { once: true });
    return () => window.removeEventListener("pointerdown", again);
  }, [voice.blocked, choosing]);
  useEffect(() => {
    const timer = setTimeout(() => greetRef.current(), 600);
    return () => clearTimeout(timer);
  }, []);

  /** Acts on something said aloud: picking talk or write, or an answer for the chat. */
  function hear(text: string) {
    misses.current = 0;
    const words = text
      .trim()
      .toLowerCase()
      .replace(/[.!?,]+$/, "");
    if (SAYS_WRITE.test(words)) {
      startWriting();
      voice.speak("Okay! Write it in the box.");
    } else if (choosing && SAYS_TALK.test(words)) {
      setChoosing(false);
      voice.speak(turns.length ? "Great, let's talk!" : "Great, let's talk! What do you want to become?");
    } else {
      send(text, { spoken: true });
    }
  }

  // Opens the mic whenever it is the student's turn in a spoken conversation.
  const myTurn = talking && !voice.speaking && !voice.listening && !locked && !needGrade && !failed;
  const listenRef = useRef(() => {});
  useEffect(() => {
    listenRef.current = () =>
      voice.listen(
        (text) => hear(text),
        (broken) => {
          misses.current += 1;
          if (broken || misses.current >= 3) setTalking(false);
          // Without a working microphone, writing is the way forward.
          if (broken) setWriting(true);
        },
      );
  });
  useEffect(() => {
    if (!myTurn) return;
    // A short pause, so Ollie doesn't hear the end of his own voice.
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
          goal: goalContext(now.goal ?? goal, now.done ?? doneMissions),
        }),
      });
      if (!res.ok || !res.body) throw new Error(`guide request failed: ${res.status}`);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = "";
      let bot: Partial<GuideTurn> = {};
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += value;
        const partial = (await parsePartialJson(text)).value;
        if (partial && typeof partial === "object") {
          bot = partial as Partial<GuideTurn>;
          answer(bot);
        }
      }
      if (!bot.question) throw new Error("guide reply was incomplete");
      // Only finished turns are saved, so coming back never restores half an answer.
      const finished = withReply(bot);
      saveGuide(finished);
      voice.speak([bot.say, ...(bot.steps ?? []), bot.question].filter(Boolean).join(" "));
      // The reply can ask the app to draw a roadmap, save a goal, or both.
      const current = (now.goal ?? goal)?.title;
      if (bot.roadmap || (bot.setGoal && bot.setGoal !== current)) {
        const index = finished.length - 1;
        withGrade(now.grade ?? profile.grade, (grade) => void carryOut(finished, index, grade));
      }
    } catch (error) {
      console.error(error);
      setTurns(history);
      setFailed(true);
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
    setPicked(null);
    setFailed(false);
    setInput("");
  }

  // Only the student's choice brings up the text box.
  const form = (big: boolean) =>
    !showBox ? (
      !choosing && (
        <Button variant="ghost" className="self-center !py-1 text-base" onClick={startWriting}>
          ⌨️ Write instead
        </Button>
      )
    ) : (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className={`flex w-full items-center gap-2 rounded-full border-2 border-violet-300 bg-white shadow-lg focus-within:border-violet-600 ${
          big ? "p-2" : "p-1.5"
        }`}
      >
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
          placeholder={big ? "" : "Or type your own answer…"}
          className={`min-w-0 flex-1 bg-transparent px-4 font-semibold focus:outline-none ${big ? "py-3 text-2xl" : "py-2 text-lg"}`}
        />
        <Button type="submit" disabled={locked || !input.trim()} aria-label="Send" className="!px-5 !py-2">
          →
        </Button>
      </form>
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

  const mood: Mood = voice.listening ? "listening" : locked ? "thinking" : voice.speaking ? "speaking" : "idle";
  const lastReply = turns.findLast((t) => t.bot)?.bot;
  const ollie = (
    <OlliePanel
      mood={mood}
      canListen={voice.canListen}
      canSpeak={voice.canSpeak}
      muted={voice.muted}
      problem={voice.problem}
      disabled={locked}
      talking={talking}
      onTalk={talking ? stopTalking : startTalking}
      onTap={() =>
        voice.speaking
          ? voice.quiet()
          : voice.speak(
              choosing
                ? greeting
                : lastReply
                  ? `${lastReply.say ?? ""} ${lastReply.question ?? ""}`
                  : "What do you want to become?",
            )
      }
      onMute={() => {
        if (!voice.muted) stopTalking();
        voice.toggleMute();
      }}
    />
  );
  const talkOrWrite = choosing && !locked && (
    <div className="space-y-3 rounded-3xl border-2 border-violet-300 bg-white p-4 text-center">
      <p className="text-xl font-black text-violet-950">Do you want to talk or write?</p>
      <div className="flex flex-wrap justify-center gap-3">
        {voice.canListen && (
          <Button className="!py-2" onClick={startTalking}>
            🎤 Talk
          </Button>
        )}
        <Button variant="secondary" className="!py-2" onClick={startWriting}>
          ⌨️ Write
        </Button>
      </div>
    </div>
  );
  // The home screen uses more of a wide window than the other pages.
  const wide = "relative left-1/2 w-[min(80rem,calc(100vw-2rem))] -translate-x-1/2";

  if (turns.length === 0) {
    return (
      <div className={`${wide} flex min-h-[calc(100dvh-8.5rem)] flex-col gap-4 lg:flex-row`}>
        {ollie}
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 text-center">
          {goalBar}
          <h1 className="text-4xl font-black text-violet-950 sm:text-5xl">What do you want to become?</h1>
          {talkOrWrite}
          {form(true)}
          <button
            onClick={() => send("I don't know yet")}
            className="text-lg font-bold text-violet-700 underline underline-offset-4 hover:text-violet-900"
          >
            I don&apos;t know yet
          </button>
        </div>
      </div>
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
    <div className={`${wide} flex h-[calc(100dvh-8.5rem)] min-h-96 flex-col gap-3 lg:flex-row lg:gap-6`}>
      {ollie}
      <div className={`grid min-h-0 flex-1 grid-rows-1 gap-6 ${shown ? "lg:grid-cols-2" : "mx-auto w-full max-w-2xl"}`}>
        <section aria-label="Conversation" className="flex min-h-0 min-w-0 flex-col gap-3">
          <div className="flex justify-end">
            <button
              onClick={restart}
              disabled={locked}
              className="font-bold text-violet-700 hover:underline disabled:opacity-50"
            >
              {confirmRestart ? "Tap again to clear this chat" : "↺ Start over"}
            </button>
          </div>

          {goalBar}

          <div ref={list} className="relative min-h-0 flex-1 space-y-5 overflow-y-auto px-1">
            {turns.map((t, i) => {
              const last = i === turns.length - 1;
              return (
                <div key={i} ref={last ? latest : undefined} className="space-y-3">
                  <p className="animate-rise ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-violet-600 px-4 py-2 text-lg font-bold text-white">
                    {t.spoken ? "🎤 Voice message" : t.user}
                  </p>
                  {(t.bot || (last && busy)) && (
                    <div className="animate-rise flex items-start gap-3" aria-live={last ? "polite" : undefined}>
                      <Ollie size={48} className={`shrink-0 ${last && busy ? "animate-bounce" : ""}`} />
                      <div className="min-w-0 flex-1 space-y-3">
                        {!t.bot?.say && <p className="text-lg font-bold text-slate-500">Ollie is thinking…</p>}
                        {t.bot?.say && <p className="text-lg font-semibold text-slate-700">{t.bot.say}</p>}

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

                        {t.bot?.question && <p className="text-xl font-black text-violet-950">{t.bot.question}</p>}

                        {last && !locked && (
                          <div className="flex flex-wrap gap-2">
                            {t.bot?.choices?.map((c) => (
                              <button
                                key={c}
                                onClick={() => send(c)}
                                className="animate-rise rounded-full border-2 border-violet-300 bg-white px-4 py-2 text-lg font-bold text-violet-800 transition hover:bg-violet-600 hover:text-white active:scale-95 focus-visible:outline-4 focus-visible:outline-sky-400"
                              >
                                {c}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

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

          {talkOrWrite}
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
  );
}
