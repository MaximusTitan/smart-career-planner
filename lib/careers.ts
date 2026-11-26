import { generateText, Output } from "ai";
import { z } from "zod";
import { KID_RULES, MODEL } from "./ai";

const detailSchema = (stages: number) =>
  z.object({
    day: z.array(z.string()).length(3).describe("3 short things you do in a day"),
    skills: z.array(z.string()).length(3).describe("3 one-or-two-word skills"),
    pay: z.number().int().min(1).max(4).describe("1-4 how well it usually pays; shown as icons"),
    demand: z.number().int().min(1).max(4).describe("1-4 how much the job is needed; shown as icons"),
    studyNow: z.array(z.string()).length(3).describe("school subjects to enjoy now"),
    studyLater: z.array(z.string()).length(3).describe("what to study when older"),
    roadmap: z
      .array(
        z.object({
          grade: z.string().describe("the stage name exactly as given in the prompt"),
          subjects: z.string().describe("subjects to focus on, e.g. Maths and Art"),
          tryIt: z.string().describe("one fun thing to try, max 8 words"),
          mission: z.string().describe("a small mission, max 6 words"),
        }),
      )
      .length(stages),
  });

/** Writes the day, skills, study ideas and the four-stage roadmap for a career. */
export async function writeCareerDetails(title: string, summary: string, labels: string[], guidance = "") {
  const { output } = await generateText({
    model: MODEL,
    output: Output.object({ schema: detailSchema(labels.length) }),
    system: KID_RULES,
    prompt: `Write the details for the career "${title}" for this student. Use simple words that suit their grade.
The ${labels.length} roadmap stages, in order, are: ${labels.join(", ")}. The first stage is what to do now, and each later stage builds toward the job. Give each stage a fun thing to try and a small mission that fit that stage's age. ${guidance}

${summary}`,
  });
  // Keep the stage names exactly as the map expects them, whatever the model wrote.
  return { ...output, roadmap: output.roadmap.map((s, i) => ({ ...s, grade: labels[i] ?? s.grade })) };
}
