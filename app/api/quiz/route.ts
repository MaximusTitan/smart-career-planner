import { aiConfigured } from "@/lib/ai";
import { isSignedIn, unauthorized } from "@/lib/api-auth";
import { buildQuiz, quizRequestSchema } from "@/lib/games";

// A round of a career game. Signed-in only, because each call uses AI credits.
export async function POST(request: Request) {
  if (!(await isSignedIn(request))) return unauthorized();
  const parsed = quizRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request" }, { status: 400 });
  if (!aiConfigured()) return Response.json({ error: "AI is not set up" }, { status: 503 });

  try {
    return Response.json({ questions: await buildQuiz(parsed.data) });
  } catch (error) {
    console.error("quiz build failed", error);
    return Response.json({ error: "Could not make the game" }, { status: 502 });
  }
}
