import { z } from "zod";
import { profileSummary } from "./ai";
import { writeCareerDetails } from "./careers";
import { EMPTY_PROFILE, fullStageLabels } from "./options";
import type { Career } from "./types";

export const goalRequestSchema = z.object({
  title: z.string().min(1).max(80),
  emoji: z.string().max(16),
  tagline: z.string().max(120),
  name: z.string().max(30).optional(),
  grade: z.number().int().min(1).max(12),
});

/** Writes the complete roadmap, with missions, for a career from the conversation. It can become their goal. */
export async function buildGoal({ title, emoji, tagline, name, grade }: z.infer<typeof goalRequestSchema>) {
  const summary = profileSummary({ ...EMPTY_PROFILE, name: name ?? "", grade });
  const details = await writeCareerDetails(
    title,
    summary,
    fullStageLabels(grade),
    "Together the stages are the complete, honest path to this job: what to study at school, the degree or training needed after school, how people get their first job, and how they grow into the career.",
  );
  const goal: Career = {
    id:
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "my-goal",
    title,
    emoji,
    tagline,
    whyFit: "You picked this as your goal. Let's see where it takes you!",
    fit: "great",
    ...details,
  };
  return goal;
}
