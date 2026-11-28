"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui";
import { authHeaders } from "@/lib/auth-headers";
import { askedLevel, CHEERS, LEVELS, spokenChoice, stepLevel, type Level, type Question } from "@/lib/game-words";
import { roleModelFor } from "@/lib/role-models";

const LETTERS = ["A", "B", "C", "D"];

/** Takes something said aloud. True if it was meant for the game. */
export type GameEars = RefObject<((words: string) => boolean) | null>;

type Voice = {
  /** Says this now, in place of anything being said. */
  now: (text: string) => void;
  /** Says this after what is already being said. */
  next: (text: string) => void;
};

type Props = {
  career: string;
  startLevel: Level;
  grade: number | null;
  endpoint?: string;
  /** Given on the talking screen: Ollie reads the game aloud and moves on by himself. */
  voice?: Voice;
  earsRef?: GameEars;
};

/** A quiz about a career, at whichever of five levels the student likes. */
export function CareerGame(props: Props) {
  const [level, setLevel] = useState(props.startLevel);
  const [round, setRound] = useState(0);
  // Questions already played, so a new round brings new ones.
  const [asked, setAsked] = useState<string[]>([]);

  function play(next: Level, seen: string[] = []) {
    setAsked((a) => [...a, ...seen].slice(-30));
    setLevel(next);
    setRound((r) => r + 1);
  }

  return (
    <section
      aria-label={`${props.career} game`}
      className="animate-rise rounded-[2rem] bg-gradient-to-br from-violet-500 via-fuchsia-500 to-sky-500 p-1.5 text-left shadow-xl"
    >
      <div className="space-y-4 rounded-[1.65rem] bg-white p-4">
        <h3 className="text-2xl font-black text-violet-950">🎮 {props.career} game</h3>
        <div role="group" aria-label="How hard?" className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              aria-pressed={l.id === level}
              onClick={() => l.id !== level && play(l.id)}
              className={`rounded-full border-2 px-3 py-1 text-base font-extrabold focus-visible:outline-4 focus-visible:outline-sky-400 ${
                l.id === level
                  ? "border-violet-600 bg-violet-600 text-white"
                  : "border-violet-200 bg-white text-violet-900 hover:bg-violet-100"
              }`}
            >
              {l.emoji} {l.label}
            </button>
          ))}
        </div>
        <Round key={round} {...props} level={level} asked={asked} play={play} />
      </div>
    </section>
  );
}

function Round({
  career,
  level,
  grade,
  asked,
  play,
  endpoint = "/api/quiz",
  voice,
  earsRef,
}: Omit<Props, "startLevel"> & { level: Level; asked: string[]; play: (level: Level, seen?: string[]) => void }) {
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [index, setIndex] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [firstGo, setFirstGo] = useState(0);
  const [cheer, setCheer] = useState(0);
  const loaded = useRef(false);

  const speaker = useRef(voice);
  useEffect(() => {
    speaker.current = voice;
  });

  useEffect(() => {
    if (loaded.current) return;
    const stop = new AbortController();
    async function load() {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ career: career.slice(0, 80), level, grade, asked }),
        signal: stop.signal,
      });
      if (!res.ok) throw new Error(`quiz request failed: ${res.status}`);
      const data = (await res.json()) as { questions: Question[] };
      loaded.current = true;
      setQuestions(data.questions);
    }
    load().catch((error) => {
      if (stop.signal.aborted) return;
      console.error(error);
      setFailed(true);
    });
    return () => stop.abort();
  }, [endpoint, career, level, grade, asked, tries]);

  const question = questions?.[index];
  const finished = questions !== null && index >= questions.length;
  // Someone who did well in this line of work, a different one each time a game ends.
  const hero = roleModelFor(career, asked.length);

  // Each new question is read out on the talking screen.
  useEffect(() => {
    if (!question) return;
    speaker.current?.next(`Question ${index + 1}. ${question.question}`);
    speaker.current?.next(question.options.map((o, i) => `${LETTERS[i]}: ${o}.`).join(" "));
  }, [question, index]);

  function next() {
    setIndex((i) => i + 1);
    setMissed([]);
    setSolved(false);
    if (questions && index + 1 >= questions.length)
      speaker.current?.next(
        `You tried every question! I'm proud of you. ${hero ?? ""} Say harder, easier, or play again.`,
      );
  }

  const moveOn = useRef(next);
  useEffect(() => {
    moveOn.current = next;
  });
  // Nothing to tap while talking: a right answer leads straight to the next question.
  const talking = voice !== undefined;
  useEffect(() => {
    if (!solved || !talking) return;
    const timer = setTimeout(() => moveOn.current(), 3000);
    return () => clearTimeout(timer);
  }, [solved, talking]);

  function choose(i: number) {
    if (!question || solved || missed.includes(i)) return;
    if (i === question.answer) {
      setSolved(true);
      if (missed.length === 0) setFirstGo((n) => n + 1);
      speaker.current?.now(`Yes, that's right! ${question.why}`);
    } else {
      // A different happy story each time, starting somewhere new in the list.
      const story = (cheer + index) % CHEERS.length;
      setMissed((m) => [...m, i]);
      setCheer((c) => c + 1);
      speaker.current?.now(`Never mind, you can try again! ${CHEERS[story]}`);
    }
  }

  const seen = () => questions?.map((q) => q.question) ?? [];

  const hear = (words: string) => {
    // Leaving the game is for Ollie to answer.
    if (/\b(stop|quit|close|exit|enough)\b/i.test(words)) return false;
    const pick = question && !solved ? spokenChoice(words, question.options) : null;
    if (pick !== null) {
      choose(pick);
      return true;
    }
    const wanted = askedLevel(words, level);
    // "That was easy" is just a remark; a new level is asked for in words like these.
    if (wanted && /\b(harder|easier|hardest|easiest|too|boring|bored|questions?|game|quiz|level|mode)\b/i.test(words)) {
      play(wanted, seen());
      return true;
    }
    if (finished && /\b(again|play|more|another)\b/i.test(words)) {
      play(level, seen());
      return true;
    }
    if (solved && /\bnext\b/i.test(words)) {
      next();
      return true;
    }
    // A word or two that made no sense is most likely a misheard answer, so the game stays.
    if (finished || words.trim().split(/\s+/).length > 2) return false;
    if (question && !solved) speaker.current?.now("Say A, B, C or D, or tap your answer.");
    return true;
  };
  useEffect(() => {
    if (!earsRef) return;
    earsRef.current = hear;
    return () => {
      earsRef.current = null;
    };
  });

  if (failed)
    return (
      <div role="alert" className="space-y-3 rounded-2xl bg-sky-100 p-4">
        <p className="text-lg font-bold text-sky-950">Ollie couldn&apos;t set up the game. Shall we try again?</p>
        <Button
          onClick={() => {
            setFailed(false);
            setTries((t) => t + 1);
          }}
        >
          Try again 🔁
        </Button>
      </div>
    );

  if (!questions)
    return (
      <p role="status" className="animate-pulse py-6 text-center text-xl font-black text-violet-800">
        🪄 Ollie is making your questions…
        {(level === "hard" || level === "hardest") && (
          <span className="block text-base font-bold">Tricky ones take a little longer to check.</span>
        )}
      </p>
    );

  if (finished)
    return (
      <div role="status" className="space-y-3 text-center">
        <p aria-hidden className="animate-bounce text-6xl">
          🏆
        </p>
        <p className="text-2xl font-black text-violet-950">You tried every question!</p>
        <p className="text-lg font-bold text-slate-700">
          {firstGo === questions.length
            ? "All of them right on the first go. Amazing!"
            : `${firstGo} right on the first go, and every try made your brain stronger.`}
        </p>
        {hero && (
          <p className="rounded-2xl bg-sky-100 p-3 text-base font-bold text-sky-950">
            ⭐ {hero} One day, it could be you!
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {level !== "hardest" && <Button onClick={() => play(stepLevel(level, 1), seen())}>Harder 🔥</Button>}
          <Button variant="success" onClick={() => play(level, seen())}>
            Play again 🔁
          </Button>
          {level !== "easiest" && (
            <Button variant="secondary" onClick={() => play(stepLevel(level, -1), seen())}>
              Easier 🌱
            </Button>
          )}
        </div>
      </div>
    );

  if (!question) return null;

  return (
    <div className="space-y-3">
      <p className="text-sm font-extrabold text-violet-700">
        Question {index + 1} of {questions.length}
      </p>
      <p className="text-xl font-black text-violet-950">{question.question}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {question.options.map((option, i) => {
          const wrong = missed.includes(i);
          const right = solved && i === question.answer;
          return (
            <li key={option}>
              <button
                onClick={() => choose(i)}
                disabled={solved || wrong}
                className={`flex h-full w-full items-center gap-3 rounded-2xl border-4 p-3 text-left text-lg font-bold transition focus-visible:outline-4 focus-visible:outline-sky-400 ${
                  right
                    ? "scale-105 border-emerald-600 bg-emerald-100 text-emerald-950"
                    : wrong
                      ? "border-slate-200 bg-slate-100 text-slate-600"
                      : "border-violet-200 bg-white text-violet-950 hover:-translate-y-1 hover:border-violet-500 hover:shadow-md"
                }`}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-600 font-black text-white">
                  {right ? "✓" : LETTERS[i]}
                </span>
                {option}
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite">
        {solved ? (
          <div className="animate-rise space-y-2 rounded-2xl bg-emerald-100 p-4">
            <p className="text-xl font-black text-emerald-900">🎉 Yes, that&apos;s right!</p>
            <p className="text-base font-bold text-emerald-950">{question.why}</p>
            <Button variant="success" onClick={next}>
              {index + 1 < questions.length ? "Next question →" : "Finish 🏁"}
            </Button>
          </div>
        ) : (
          missed.length > 0 && (
            <div key={cheer} className="animate-rise rounded-2xl bg-sky-100 p-4">
              <p className="text-xl font-black text-sky-950">Never mind, you can try again! 💪😊</p>
              <p className="text-base font-bold text-sky-950">{CHEERS[(cheer - 1 + index) % CHEERS.length]}</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
