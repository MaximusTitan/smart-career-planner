import { z } from "zod";
import { aiConfigured } from "@/lib/ai";
import { isSignedIn, unauthorized } from "@/lib/api-auth";
import { ollieAudio } from "@/lib/speech";

const body = z.object({ text: z.string().min(1).max(900) });

// Turns one of Ollie's replies into speech. Signed-in only, because each call uses AI credits.
export async function POST(request: Request) {
  if (!(await isSignedIn(request))) return unauthorized();
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response("Bad request", { status: 400 });
  if (!aiConfigured()) return new Response("AI is not set up", { status: 503 });

  try {
    return await ollieAudio(parsed.data.text);
  } catch (error) {
    console.error("speech failed", error);
    return new Response("Could not make speech", { status: 502 });
  }
}
