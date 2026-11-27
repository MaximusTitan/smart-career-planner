"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// The parts of the browser's speech recognition used here (TypeScript doesn't ship these types).
type Recognition = {
  lang: string;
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

const MUTE_KEY = "ollie-muted";

function savedMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

const language = () => (navigator.language.startsWith("en") ? navigator.language : "en-US");

/** Emojis are for the eyes: the voice would read their names out. */
const speakable = (text: string) => text.replace(/[\p{Extended_Pictographic}‍️]/gu, "").trim();

/**
 * Lets Ollie talk and listen using the browser's own voice features.
 * Only used in components that render in the browser.
 */
export function useVoice() {
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
  const canListen = recognitionClass() !== undefined;
  const [muted, setMuted] = useState(savedMuted);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const mutedRef = useRef(muted);
  const recognition = useRef<Recognition | null>(null);
  // Holds the sentences being spoken, so a browser can't drop them before they finish.
  const queue = useRef<SpeechSynthesisUtterance[]>([]);

  const quiet = useCallback(() => {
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
      window.speechSynthesis?.cancel();
      recognition.current?.abort();
      recognition.current = null;
    },
    [],
  );

  /** Some phones only allow sound that starts from a tap, so call this inside one. */
  function prime() {
    if (canSpeak && !mutedRef.current && !window.speechSynthesis.speaking) {
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
    }
  }

  function speak(text: string) {
    quiet();
    setProblem(null);
    if (!canSpeak || mutedRef.current) return;
    // One sentence at a time: some browsers cut off long speech.
    const sentences = speakable(text).match(/[^.!?]+[.!?]*/g) ?? [];
    queue.current = sentences.map((sentence, i) => {
      const u = new SpeechSynthesisUtterance(sentence.trim());
      u.lang = language();
      u.pitch = 1.2;
      if (i === sentences.length - 1) u.onend = () => setSpeaking(false);
      u.onerror = (e) => {
        setSpeaking(false);
        // Browsers may keep a page silent until it has been touched once.
        if (e.error === "not-allowed") setProblem("Tap me to hear my voice.");
      };
      return u;
    });
    // Counts as speaking straight away, so the mic doesn't open before the sound starts.
    setSpeaking(sentences.length > 0);
    queue.current.forEach((u) => window.speechSynthesis.speak(u));
  }

  function toggleMute() {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    if (next) quiet();
    try {
      localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    } catch {}
  }

  /** Listens once, until the speaker pauses. onDone gets what was said; onNothing runs if nothing was heard. */
  function listen(onDone: (text: string) => void, onNothing: () => void) {
    const Recognizer = recognitionClass();
    if (!Recognizer) return;
    quiet();
    stopListening();
    setProblem(null);
    const r = new Recognizer();
    let heard = "";
    r.lang = language();
    r.interimResults = true;
    r.onresult = (e) => {
      heard = Array.from(e.results, (result) => result[0].transcript).join("");
    };
    r.onerror = (e) => {
      if (e.error === "aborted") return;
      setProblem(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Please allow the microphone so I can hear you."
          : e.error === "no-speech"
            ? "I didn't hear anything. Tap the mic and try again."
            : "I couldn't hear you. You can type instead.",
      );
    };
    r.onend = () => {
      // Ignored if this listening session was cancelled or replaced.
      if (recognition.current !== r) return;
      recognition.current = null;
      setListening(false);
      if (heard.trim()) onDone(heard);
      else onNothing();
    };
    recognition.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setProblem("I couldn't start the microphone. You can type instead.");
      onNothing();
    }
  }

  return {
    canSpeak,
    canListen,
    muted,
    speaking,
    listening,
    problem,
    prime,
    speak,
    quiet,
    toggleMute,
    listen,
    stopListening,
  };
}
