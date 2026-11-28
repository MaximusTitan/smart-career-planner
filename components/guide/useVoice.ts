"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { authHeaders } from "@/lib/auth-headers";
import { cutInAt, onlyStopping } from "./interrupt";

// The parts of the browser's speech recognition used here (TypeScript doesn't ship these types).
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function recognitionClass(): (new () => Recognition) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, new () => Recognition>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

// How long to wait for someone to start, and how long a quiet gap means they have finished.
const START_WAIT = 15000;
const PAUSE_WAIT = 2000;
const LONGEST = 90000;
// A one-word answer needs less of a gap, and a sentence left hanging needs more.
const SHORT_WAIT = 1200;
const THINKING_WAIT = 4000;
const WHOLE_ANSWERS = new Set(["yes", "yeah", "yep", "no", "nope", "ok", "okay", "talk", "write", "type"]);
const HANGING = new Set(
  "a an and are as at because but er hmm i if in is like my of or so that the then to um uh want when with".split(" "),
);

/** How long to stay quiet before taking it that the student has finished, judging by what they said. */
function pauseAfter(heard: string) {
  const words = heard.toLowerCase().match(/[a-z']+/g) ?? [];
  if (words.length === 1 && WHOLE_ANSWERS.has(words[0])) return SHORT_WAIT;
  return HANGING.has(words[words.length - 1]) ? THINKING_WAIT : PAUSE_WAIT;
}

/** Indian English for students in India, whatever the browser's own setting, as it hears the accent better. */
function language() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (zone === "Asia/Kolkata" || zone === "Asia/Calcutta") return "en-IN";
  return navigator.language.startsWith("en") ? navigator.language : "en-US";
}

/** Joins the pieces heard so far. Some phones repeat everything in each new piece, so repeats are dropped. */
const joinHeard = (pieces: string[]) =>
  pieces.reduce((all, piece) => (all && piece.trim().startsWith(all.trim()) ? piece : all + piece), "");

/** The most human-sounding voice the device has for the language, if it names one. */
function naturalVoice(lang: string) {
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  const local = voices.filter((v) => v.lang.replace("_", "-") === lang);
  return local.find((v) => /natural|neural|premium|enhanced|google/i.test(v.name)) ?? local.find((v) => v.default);
}

/** Emojis are for the eyes: the voice would read their names out. */
const speakable = (text: string) => text.replace(/[\p{Extended_Pictographic}‍️]/gu, "").trim();

/**
 * Lets Ollie talk and listen using the browser's own voice features.
 * Only used in components that render in the browser.
 */
export function useVoice(speakEndpoint = "/api/speak") {
  const canSpeak = typeof window !== "undefined";
  const player = useRef<HTMLAudioElement>(null);
  // Counts requests to speak, so audio that arrives late for old words is never played.
  const saying = useRef(0);
  // What Ollie is saying and whether he still is, so the mic can tell his voice from the student's.
  const spoken = useRef("");
  const talkingNow = useRef(false);
  const quietSince = useRef(0);
  // Set when the student was heard talking over Ollie, so the words that follow count as theirs.
  const forced = useRef(false);
  const sounds = useRef(new Map<string, string>());
  // Sentences waiting to be spoken, each with its audio already being made.
  const line = useRef<{ words: string; audio: Promise<string> }[]>([]);
  const playing = useRef(false);
  const canListen = recognitionClass() !== undefined;
  // Ollie's voice is on every time the screen opens; muting lasts until then.
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // True when the browser refused to play sound before the page was touched.
  const [blocked, setBlocked] = useState(false);
  const startCheck = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    talkingNow.current = speaking;
    if (!speaking) quietSince.current = Date.now();
  }, [speaking]);
  const mutedRef = useRef(muted);
  const recognition = useRef<Recognition | null>(null);
  // Holds the sentences being spoken, so a browser can't drop them before they finish.
  const queue = useRef<SpeechSynthesisUtterance[]>([]);

  const quiet = useCallback(() => {
    talkingNow.current = false;
    saying.current += 1;
    line.current = [];
    playing.current = false;
    player.current?.pause();
    clearTimeout(startCheck.current);
    queue.current = [];
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  /** Throws away whatever is being heard, without sending it. */
  const stopListening = useCallback(() => {
    const r = recognition.current;
    recognition.current = null;
    r?.abort();
    setListening(false);
  }, []);

  useEffect(
    () => () => {
      saying.current += 1;
      player.current?.pause();
      window.speechSynthesis?.cancel();
      recognition.current?.abort();
      recognition.current = null;
    },
    [],
  );

  const audio = () => (player.current ??= new Audio());

  /** Some phones only allow sound that starts from a tap, so call this inside one. */
  function prime() {
    const a = audio();
    if (mutedRef.current || !a.paused) return;
    a.onended = null;
    a.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
    a.play().catch(() => {});
  }

  /** Speaks in Ollie's natural voice, or the device's own voice if that can't be fetched. */
  function speak(text: string) {
    quiet();
    setProblem(null);
    setBlocked(false);
    spoken.current = "";
    forced.current = false;
    more(text);
  }

  /** Adds to what Ollie is saying. Its audio is made while the earlier words are still playing. */
  function more(text: string) {
    const words = speakable(text).slice(0, 900);
    if (!canSpeak || mutedRef.current || !words) return;
    spoken.current = `${spoken.current} ${words}`.trim();
    // Counts as speaking straight away, so the mic knows his voice is coming.
    talkingNow.current = true;
    setSpeaking(true);
    const audioUrl = fetchAudio(words);
    // Failures are dealt with when its turn to play comes.
    audioUrl.catch(() => {});
    line.current.push({ words, audio: audioUrl });
    if (!playing.current) void playLine(saying.current);
  }

  async function fetchAudio(words: string) {
    const made = sounds.current.get(words);
    if (made) return made;
    const res = await fetch(speakEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({ text: words }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error(`speech request failed: ${res.status}`);
    const url = URL.createObjectURL(await res.blob());
    // Repeats, such as the greeting, are not paid for twice.
    sounds.current.set(words, url);
    return url;
  }

  /** Plays the waiting sentences one after another. "turn" stops it if he is quietened. */
  async function playLine(turn: number) {
    playing.current = true;
    while (turn === saying.current && line.current.length > 0) {
      const next = line.current[0];
      try {
        const url = await next.audio;
        if (turn !== saying.current) return;
        await playToEnd(url);
        if (turn !== saying.current) return;
        line.current.shift();
      } catch (error) {
        if (turn !== saying.current) return;
        const rest = line.current.map((item) => item.words).join(" ");
        line.current = [];
        playing.current = false;
        // The browser held the sound back until the page is touched.
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          setSpeaking(false);
          setBlocked(true);
          setProblem("Tap me to hear my voice.");
        } else speakOnDevice(rest);
        return;
      }
    }
    playing.current = false;
    setSpeaking(false);
  }

  function playToEnd(url: string) {
    return new Promise<void>((resolve, reject) => {
      const a = audio();
      a.onended = () => resolve();
      a.onerror = () => reject(new Error("audio could not play"));
      a.src = url;
      a.play().catch(reject);
    });
  }

  /** The student started talking: Ollie stops at once. */
  function cutOff() {
    forced.current = true;
    quiet();
  }

  function speakOnDevice(words: string) {
    if (!("speechSynthesis" in window)) return setSpeaking(false);
    // One sentence at a time: some browsers cut off long speech.
    const sentences = words.match(/[^.!?]+[.!?]*/g) ?? [];
    queue.current = sentences.map((sentence, i) => {
      const u = new SpeechSynthesisUtterance(sentence.trim());
      u.lang = language();
      u.voice = naturalVoice(u.lang) ?? null;
      u.pitch = 1.05;
      u.rate = 0.95;
      u.onstart = () => clearTimeout(startCheck.current);
      if (i === sentences.length - 1)
        u.onend = () => {
          clearTimeout(startCheck.current);
          setSpeaking(false);
        };
      u.onerror = (e) => {
        clearTimeout(startCheck.current);
        setSpeaking(false);
        // Browsers may keep a page silent until it has been touched once.
        if (e.error === "not-allowed") {
          setBlocked(true);
          setProblem("Tap me to hear my voice.");
        }
      };
      return u;
    });
    // Counts as speaking straight away, so the mic doesn't open before the sound starts.
    setSpeaking(sentences.length > 0);
    queue.current.forEach((u) => window.speechSynthesis.speak(u));
    // If the sound never starts, don't leave the conversation waiting for it to end.
    startCheck.current = setTimeout(() => {
      setSpeaking(false);
      setBlocked(true);
    }, 5000);
  }

  function toggleMute() {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    if (next) quiet();
  }

  /**
   * Listens until the speaker has clearly finished. onDone gets what was said.
   * onNothing runs if nothing was heard; "broken" means the microphone can't be used at all.
   */
  function listen(onDone: (text: string) => void, onNothing: (broken: boolean) => void) {
    const Recognizer = recognitionClass();
    if (!Recognizer) return;
    stopListening();
    setProblem(null);
    const r = new Recognizer();
    let heard = "";
    let broken = false;
    // Kept from earlier stretches, when the browser stops listening before the student has finished.
    let carried = "";
    let lastWordAt = 0;
    let gap = PAUSE_WAIT;
    let timeUp = false;
    // Words at the start that were Ollie's voice, not the student's.
    let skip = 0;
    // True while swapping to a clean session, once Ollie has finished.
    let fresh = false;
    let cutIn = false;
    let waiting = false;
    let pause: ReturnType<typeof setTimeout>;
    let longest: ReturnType<typeof setTimeout>;
    const finish = () => {
      timeUp = true;
      r.stop();
    };
    const stopAfter = (ms: number) => {
      clearTimeout(pause);
      pause = setTimeout(finish, ms);
    };
    // The last of Ollie's words can arrive a moment after he stops. Only a longer run of nothing but
    // his words counts as that, so a quick "yes" or "pilot" from the student is never thrown away.
    const lateEcho = (words: string[]) =>
      Date.now() - quietSince.current < 900 && words.length - skip >= 3 && cutInAt(words, spoken.current) === null;
    // The time limits start only once it is the student's turn.
    const startWaiting = () => {
      if (waiting) return;
      waiting = true;
      stopAfter(START_WAIT);
      longest = setTimeout(finish, LONGEST);
    };
    const watch = setInterval(() => {
      if (talkingNow.current) return;
      startWaiting();
      // He picked up Ollie's own voice: begin again clean, so it can't swallow the student's answer.
      if (skip > 0 && !cutIn && !forced.current && !fresh) {
        fresh = true;
        r.abort();
      }
    }, 100);
    r.lang = language();
    // Keep listening through short pauses, so a student who stops to think isn't cut off.
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      const words = joinHeard(Array.from(e.results, (result) => result[0].transcript))
        .split(/\s+/)
        .filter(Boolean);
      if (!cutIn && forced.current) {
        cutIn = true;
        skip = cutInAt(words, spoken.current) ?? skip;
        startWaiting();
      } else if (!cutIn && talkingNow.current) {
        const start = cutInAt(words, spoken.current);
        if (start === null) {
          skip = words.length;
          return;
        }
        // The student is talking over him: stop and listen.
        cutIn = true;
        skip = start;
        quiet();
        talkingNow.current = false;
        startWaiting();
      } else if (!cutIn && lateEcho(words)) {
        skip = words.length;
        return;
      }
      const mine = words.slice(skip);
      const stoppingOnly = cutIn && !carried && onlyStopping(mine);
      heard = stoppingOnly ? "" : [carried, ...mine].filter(Boolean).join(" ");
      lastWordAt = Date.now();
      gap = pauseAfter(heard);
      startWaiting();
      stopAfter(gap);
    };
    r.onerror = (e) => {
      if (e.error === "aborted") return;
      broken = e.error !== "no-speech";
      setProblem(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Please allow the microphone so I can hear you."
          : e.error === "no-speech"
            ? null
            : "I couldn't hear you. You can type instead.",
      );
    };
    r.onend = () => {
      if (fresh && recognition.current === r) {
        fresh = false;
        skip = 0;
        heard = "";
        quietSince.current = 0;
        try {
          r.start();
          return;
        } catch {}
      }
      // Some browsers end after a few quiet seconds. Until the full pause has passed, carry on listening.
      const stillPausing = heard && !timeUp && !broken && Date.now() - lastWordAt < gap;
      if (stillPausing && recognition.current === r) {
        carried = heard;
        skip = 0;
        try {
          r.start();
          return;
        } catch {}
      }
      clearInterval(watch);
      clearTimeout(pause);
      clearTimeout(longest);
      // Ignored if this listening session was cancelled or replaced.
      if (recognition.current !== r) return;
      recognition.current = null;
      setListening(false);
      if (heard.trim()) onDone(heard);
      // Ending while Ollie is still talking is not the student staying silent.
      else if (broken || !talkingNow.current) onNothing(broken);
    };
    recognition.current = r;
    try {
      r.start();
      setListening(true);
      if (!talkingNow.current) startWaiting();
    } catch {
      recognition.current = null;
      clearInterval(watch);
      setProblem("I couldn't start the microphone. You can type instead.");
      onNothing(true);
    }
  }

  return {
    canSpeak,
    canListen,
    muted,
    speaking,
    listening,
    problem,
    blocked,
    prime,
    speak,
    more,
    quiet,
    cutOff,
    toggleMute,
    listen,
    stopListening,
  };
}
