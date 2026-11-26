import { aiConfigured } from "@/lib/ai";
import { isSignedIn, unauthorized } from "@/lib/api-auth";
import { buildGoal, goalRequestSchema } from "@/lib/goal";

// Builds the missions for a career the student chose as their goal.
export async function POST(request: Request) {
  if (!(await isSignedIn(request))) return unauthorized();
  const parsed = goalRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request" }, { status: 400 });
  if (!aiConfigured()) return Response.json({ error: "AI is not set up" }, { status: 503 });

  try {
    return Response.json({ goal: await buildGoal(parsed.data) });
  } catch (error) {
    console.error("goal build failed", error);
    return Response.json({ error: "Could not build the goal" }, { status: 502 });
  }
}
