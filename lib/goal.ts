import { z } from "zod";
import { profileSummary } from "./ai";
import { writeCareerDetails } from "./careers";
import { EMPTY_PROFILE, stageLabels } from "./options";
import type { Career } from "./types";

export const goalRequestSchema = z.object({
  title: z.string().min(1).max(80),
  emoji: z.string().max(16),
  tagline: z.string().max(120),
  name: z.string().max(30).optional(),
  grade: z.number().int().min(1).max(12),
});

/** Turns a career the student saw in the conversation into their goal, with a map of missions. */
export async function buildGoal({ title, emoji, tagline, name, grade }: z.infer<typeof goalRequestSchema>) {
  const summary = profileSummary({ ...EMPTY_PROFILE, name: name ?? "", grade });
  const details = await writeCareerDetails(title, summary, stageLabels(grade));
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
