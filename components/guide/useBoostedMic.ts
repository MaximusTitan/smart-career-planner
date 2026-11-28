"use client";

import { useCallback, useEffect, useRef } from "react";
import { oneMicOnly } from "./useCutIn";

// How much louder the microphone is made. A limiter after it keeps loud voices from distorting.
const BOOST = 6;

/** Recent desktop Chrome browsers can listen to a sound track the app gives them. */
function canFeedRecognition() {
  const chrome = /Chrome\/(\d+)/.exec(navigator.userAgent);
  return !oneMicOnly() && Number(chrome?.[1] ?? 0) >= 135 && Boolean(navigator.mediaDevices?.getUserMedia);
}

/**
 * A louder copy of the microphone for speech recognition, so soft voices are heard. Returns a
 * function giving the sound track, or undefined where the browser's own microphone must be used.
 */
export function useBoostedMic(active: boolean) {
  const mic = useRef<{ sound: AudioContext; track: MediaStreamTrack } | null>(null);

  useEffect(() => {
    if (!active || !canFeedRecognition()) return;
    let over = false;
    let stream: MediaStream | undefined;
    let sound: AudioContext | undefined;

    async function open() {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (over) return stream.getTracks().forEach((t) => t.stop());
      sound = new AudioContext();
      // Not awaited: until the page may play sound, this simply stays unfinished.
      void sound.resume().catch(() => {});
      const louder = sound.createGain();
      louder.gain.value = BOOST;
      const limit = sound.createDynamicsCompressor();
      limit.threshold.value = -12;
      limit.knee.value = 6;
      limit.ratio.value = 12;
      const out = sound.createMediaStreamDestination();
      sound.createMediaStreamSource(stream).connect(louder).connect(limit).connect(out);
      mic.current = { sound, track: out.stream.getAudioTracks()[0] };
    }
    // Without it, recognition still listens through the browser's own microphone.
    open().catch(() => {});

    return () => {
      over = true;
      mic.current = null;
      stream?.getTracks().forEach((t) => t.stop());
      void sound?.close();
    };
  }, [active]);

  return useCallback(() => {
    const m = mic.current;
    // A sleeping sound system would pass on silence, so it is only used while running.
    return m && m.sound.state === "running" && m.track.readyState === "live" ? m.track : undefined;
  }, []);
}
