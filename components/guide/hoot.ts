let audio: AudioContext | undefined;

/** A soft two-note owl call, made in the browser. Silent if the page hasn't been allowed to make sound. */
export function hoot() {
  if (typeof window === "undefined" || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    if (audio.state !== "running") return;
    // "hoo… hoo-oo": a short note, then a longer one that falls away.
    for (const [start, length, pitch] of [
      [0, 0.28, 392],
      [0.42, 0.6, 370],
    ]) {
      const at = audio.currentTime + start;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      const soften = audio.createBiquadFilter();
      tone.type = "triangle";
      tone.frequency.setValueAtTime(pitch * 0.94, at);
      tone.frequency.linearRampToValueAtTime(pitch, at + length * 0.3);
      tone.frequency.linearRampToValueAtTime(pitch * 0.88, at + length);
      soften.type = "lowpass";
      soften.frequency.value = 800;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.16, at + length * 0.3);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + length);
      tone.connect(soften).connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + length);
    }
  } catch {}
}
