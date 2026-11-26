import { aiConfigured } from "@/lib/ai";
import { isSignedIn, unauthorized } from "@/lib/api-auth";
import { guideRequestSchema, streamGuideTurn } from "@/lib/guide";

// One turn of the home screen conversation, streamed as JSON text while it is written.
export async function POST(request: Request) {
  if (!(await isSignedIn(request))) return unauthorized();
  const parsed = guideRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response("Bad request", { status: 400 });
  if (!aiConfigured()) return new Response("AI is not set up", { status: 503 });

  return streamGuideTurn(parsed.data).toTextStreamResponse();
}
