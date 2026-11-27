import { gateway, generateSpeech } from "ai";

// A warm, natural storyteller's voice. Both can be changed with environment variables.
const SPEECH_MODEL = process.env.SPEECH_MODEL || "elevenlabs/eleven-flash-v2.5";
const SPEECH_VOICE = process.env.SPEECH_VOICE || "JBFqnCBsd6RMkjVDRZzb";

/** Ollie's words as human-sounding audio. */
export async function ollieAudio(text: string) {
  const { audio } = await generateSpeech({
    model: gateway.speechModel(SPEECH_MODEL),
    voice: SPEECH_VOICE,
    text,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(15_000),
  });
  return new Response(Buffer.from(audio.uint8Array), { headers: { "Content-Type": audio.mediaType } });
}
