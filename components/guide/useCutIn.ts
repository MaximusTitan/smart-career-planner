"use client";

import { useEffect, useRef } from "react";

const EVERY = 50;
// How long the first listen is, to learn how loud the room and Ollie's own voice are.
const LEARN = 600;
// How long the student must be heard before Ollie stops: long enough to ignore a cough or a bump.
const SPEECH = 300;
const QUIETEST = 0.045;

// Phones and tablets give the microphone to one listener at a time, so opening it here as well can stop
// Ollie hearing the words. Students there interrupt by speaking or with the Stop button.
export const oneMicOnly = () =>
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/**
 * Notices a student talking over Ollie by how loud the microphone gets. The browser's echo
 * cancelling removes most of Ollie's own voice, which words alone can't always tell apart.
 */
export function useCutIn(active: boolean, onCutIn: () => void) {
  const cut = useRef(onCutIn);
  useEffect(() => {
    cut.current = onCutIn;
  });

  useEffect(() => {
    if (!active || oneMicOnly() || !navigator.mediaDevices?.getUserMedia) return;
    let over = false;
    let stream: MediaStream | undefined;
    let sound: AudioContext | undefined;
    let timer: ReturnType<typeof setInterval>;

    async function listen() {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (over) return stream.getTracks().forEach((t) => t.stop());
      sound = new AudioContext();
      const meter = sound.createAnalyser();
      meter.fftSize = 1024;
      sound.createMediaStreamSource(stream).connect(meter);
      const samples = new Float32Array(meter.fftSize);
      let usual = 0;
      let heardFor = 0;
      let age = 0;
      timer = setInterval(() => {
        meter.getFloatTimeDomainData(samples);
        const level = Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);
        age += EVERY;
        if (age <= LEARN) {
          usual = Math.max(usual, level);
          return;
        }
        const loud = level > Math.max(QUIETEST, usual * 2);
        heardFor = loud ? heardFor + EVERY : Math.max(0, heardFor - EVERY);
        if (heardFor >= SPEECH) {
          clearInterval(timer);
          cut.current();
        }
      }, EVERY);
    }
    // If the microphone can't be opened, interrupting by words or the Stop button still works.
    listen().catch(() => {});

    return () => {
      over = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
      void sound?.close();
    };
  }, [active]);
}
