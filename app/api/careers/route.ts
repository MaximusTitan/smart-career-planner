import { isSignedIn, unauthorized } from "@/lib/api-auth";
import { generateText, Output } from "ai";
import { z } from "zod";
import { aiConfigured, KID_RULES, MODEL, profileSummary } from "@/lib/ai";
import { writeCareerDetails } from "@/lib/careers";
import { matchCareers } from "@/lib/catalog";
import { JOB_LIBRARY_RULES } from "@/lib/job-library";
import { stageLabels } from "@/lib/options";
import type { Career, Profile } from "@/lib/types";

const profileSchema = z.object({
  name: z.string().max(30),
  grade: z.number().int().min(1).max(12).nullable(),
  subjects: z.array(z.string().max(40)).max(12),
  loves: z.array(z.string().max(40)).max(12),
  goodAt: z.array(z.string().max(40)).max(12),
  quiz: z.record(z.string(), z.string().max(60)),
  extra: z.string().max(300),
  otherSubject: z.string().max(40).optional(),
  otherLove: z.string().max(40).optional(),
  otherGoodAt: z.string().max(40).optional(),
  quizOther: z.record(z.string(), z.string().max(40)).optional(),
});

// Step 1 (fast): which careers fit, with the short text shown on the Jobs screen.
const listSchema = z.object({
  careers: z
    .array(
      z.object({
        id: z.string().describe("short kebab-case id made from the title"),
        title: z.string().describe("a job name a young person knows"),
        emoji: z.string().describe("one emoji"),
        tagline: z.string().describe("one short line, max 8 words"),
        whyFit: z.string().describe("one sentence starting with 'You love', linking this child's interests to the job"),
        fit: z.enum(["great", "good", "maybe"]),
      }),
    )
    .min(5)
    .max(8),
});

async function generateCareers(profile: Profile): Promise<Career[]> {
  const summary = profileSummary(profile);
  const labels = stageLabels(profile.grade);

  const { output: list } = await generateText({
    model: MODEL,
    output: Output.object({ schema: listSchema }),
    reasoning: "none",
    system: `${KID_RULES}\n\n${JOB_LIBRARY_RULES}`,
    prompt: `Suggest 6 careers for this student, best match first.
Rank by how many of their picks a career uses: the themes that show up most often across their answers decide the top spots.
Give variety: cover at least three different kinds of work, never two versions of the same job, and include one surprising idea.
Use simple words that suit their grade.

${summary}`,
  });

  const settled = await Promise.allSettled(
    list.careers.map(async (c): Promise<Career> => {
      return { ...c, ...(await writeCareerDetails(c.title, summary, labels)) };
    }),
  );

  const careers = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  if (careers.length < 3) throw new Error("Too few careers were generated");
  return careers;
}

export async function POST(request: Request) {
  if (!(await isSignedIn(request))) return unauthorized();
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const profile = parsed.data as unknown as Profile;

  if (aiConfigured()) {
    try {
      return Response.json({ careers: await generateCareers(profile), source: "ai" });
    } catch (error) {
      console.error("AI career match failed, using offline matches", error);
    }
  }

  return Response.json({ careers: matchCareers(profile), source: "offline" });
}
