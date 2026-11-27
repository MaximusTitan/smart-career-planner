import { generateText, Output } from "ai";
import { z } from "zod";
import { KID_RULES, MODEL } from "./ai";

// The model sometimes gives an extra item (say, four skills), so lists are trimmed afterwards
// instead of the whole answer being rejected.
const list = (what: string) => z.array(z.string()).min(1).describe(what);

const detailSchema = (stages: number) =>
  z.object({
    day: list("exactly 3 short things you do in a day"),
    skills: list("exactly 3 one-or-two-word skills"),
    pay: z.number().describe("a whole number 1-4 for how well it usually pays; shown as icons"),
    demand: z.number().describe("a whole number 1-4 for how much the job is needed; shown as icons"),
    studyNow: list("exactly 3 school subjects to enjoy now"),
    studyLater: list("exactly 3 things to study when older"),
    roadmap: z
      .array(
        z.object({
          grade: z.string().describe("the stage name exactly as given in the prompt"),
          subjects: z.string().describe("subjects to focus on, e.g. Maths and Art"),
          tryIt: z.string().describe("one fun thing to try, max 8 words"),
          mission: z.string().describe("a small mission, max 6 words"),
        }),
      )
      .min(stages)
      .describe(`exactly ${stages} stages`),
  });

const icons = (n: number) => Math.min(4, Math.max(1, Math.round(n) || 1));

/** Writes the day, skills, study ideas and the four-stage roadmap for a career. */
export async function writeCareerDetails(title: string, summary: string, labels: string[], guidance = "") {
  const { output } = await generateText({
    model: MODEL,
    output: Output.object({ schema: detailSchema(labels.length) }),
    system: KID_RULES,
    reasoning: "none",
    prompt: `Write the details for the career "${title}" for this student. Use simple words that suit their grade.
The ${labels.length} roadmap stages, in order, are: ${labels.join(", ")}. The first stage is what to do now, and each later stage builds toward the job. Give each stage a fun thing to try and a small mission that fit that stage's age. ${guidance}

${summary}`,
  });
  // Keep the stage names exactly as the map expects them, whatever the model wrote.
  const three = (items: string[]) => items.slice(0, 3);
  return {
    day: three(output.day),
    skills: three(output.skills),
    studyNow: three(output.studyNow),
    studyLater: three(output.studyLater),
    pay: icons(output.pay),
    demand: icons(output.demand),
    roadmap: output.roadmap.slice(0, labels.length).map((s, i) => ({ ...s, grade: labels[i] })),
  };
}
