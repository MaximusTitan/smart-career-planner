/** Extra things that fill each page of the classic version, without changing the page itself. */
export type Extra = { emoji: string; title: string; text: string };

export type Look = {
  /** The page's sky, top to bottom. */
  sky: string;
  /** Two soft clouds of colour. */
  blobs: [string, string];
};

const GRAPE: Look = { sky: "from-violet-200 via-fuchsia-50 to-sky-200", blobs: ["bg-fuchsia-300", "bg-sky-300"] };
const OCEAN: Look = { sky: "from-sky-200 via-cyan-50 to-violet-200", blobs: ["bg-cyan-300", "bg-violet-300"] };
const MEADOW: Look = { sky: "from-emerald-200 via-teal-50 to-sky-200", blobs: ["bg-emerald-300", "bg-cyan-300"] };
const BERRY: Look = { sky: "from-rose-200 via-pink-50 to-violet-200", blobs: ["bg-rose-300", "bg-fuchsia-300"] };

export const CLASSIC_PAGES: Record<string, Look & { stickers: string[]; says: string; extras: Extra[] }> = {
  "/about": {
    ...GRAPE,
    stickers: ["🎒", "⚽", "🎨", "🔬", "🎵", "📚"],
    says: "Hoo! Tell me what you love. The more you pick, the better I know you.",
    extras: [
      { emoji: "🦉", title: "Did you know?", text: "An owl can turn its head about three quarters of the way round." },
      { emoji: "💡", title: "Try today", text: "Ask someone at home what they wanted to be when they were your age." },
      { emoji: "🌈", title: "Remember", text: "You can like many different things. That is a strength." },
    ],
  },
  "/quiz": {
    ...OCEAN,
    stickers: ["❓", "🧩", "💡", "🎲", "⭐", "🤔"],
    says: "There are no wrong answers. Pick what feels like you.",
    extras: [
      { emoji: "🧠", title: "Quick think", text: "What did you do last that made you forget about the time?" },
      { emoji: "👫", title: "Play together", text: "Guess which answers a friend would choose, then ask them." },
      { emoji: "🔁", title: "Change your mind", text: "You can take the quiz again whenever your interests change." },
    ],
  },
  "/jobs": {
    ...MEADOW,
    stickers: ["🚀", "🎮", "🩺", "✈️", "🍳", "💻"],
    says: "Look what I found! Open any job to peek inside it.",
    extras: [
      { emoji: "🚀", title: "Word magic", text: "The word astronaut comes from Greek words meaning star sailor." },
      { emoji: "🔎", title: "Mini mission", text: "Spot three different jobs on your way home today." },
      { emoji: "💬", title: "Ask a grown-up", text: "What is one surprising thing about your work?" },
    ],
  },
  "/detail": {
    ...BERRY,
    stickers: ["🔍", "🛠️", "📅", "✨", "🎯", "👀"],
    says: "Could you picture yourself doing this for a day?",
    extras: [
      { emoji: "🎭", title: "Act it out", text: "Pretend you do this job for five minutes. What would you do first?" },
      { emoji: "📚", title: "Library hunt", text: "Find one book about this job or something close to it." },
      { emoji: "✍️", title: "Wonder list", text: "Write two questions you would ask someone who does it." },
    ],
  },
  "/map": {
    ...MEADOW,
    stickers: ["🗺️", "🧭", "⛰️", "🏁", "🌳", "👣"],
    says: "Big adventures are walked one step at a time.",
    extras: [
      { emoji: "👣", title: "Start small", text: "Choose the easiest mission and begin with that one." },
      { emoji: "📅", title: "Pick a day", text: "Decide which day this week you will try your first step." },
      { emoji: "🤝", title: "Team up", text: "Tell a family member your plan so they can cheer you on." },
    ],
  },
  "/compare": {
    ...OCEAN,
    stickers: ["⚖️", "🤝", "🥇", "🥈", "💭", "⭐"],
    says: "Which one makes your eyes light up?",
    extras: [
      { emoji: "❤️", title: "Heart check", text: "Which job would you happily talk about all evening?" },
      { emoji: "🧩", title: "Mix them", text: "Could one job use skills from both? Imagine what it might be." },
      { emoji: "🕰️", title: "No rush", text: "You don't have to choose today. Exploring is the fun part." },
    ],
  },
  "/plan": {
    ...GRAPE,
    stickers: ["🏆", "🎯", "✅", "🎉", "🌟", "💪"],
    says: "Your very own plan! I'm proud of you.",
    extras: [
      { emoji: "🌟", title: "Celebrate", text: "Finished a mission? Tell someone and enjoy it." },
      { emoji: "📌", title: "Keep it close", text: "Print your plan and stick it where you will see it." },
      { emoji: "👩‍💻", title: "Hero story", text: "Ada Lovelace is often called the first computer programmer." },
    ],
  },
  "/saved": {
    ...BERRY,
    stickers: ["⚡", "💎", "📌", "🌟", "🗃️", "💜"],
    says: "Your treasure chest of favourite jobs.",
    extras: [
      { emoji: "💎", title: "Collect more", text: "Save jobs that make you curious, even unusual ones." },
      { emoji: "🔗", title: "Spot the link", text: "What do your saved jobs have in common?" },
      { emoji: "🗣️", title: "Share it", text: "Show your favourite to a teacher and ask what they think." },
    ],
  },
  "/account": {
    ...GRAPE,
    stickers: ["🎂", "📛", "🏙️", "🌟", "🎓", "💜"],
    says: "This is your own space. Only fill in what you're happy to share.",
    extras: [
      { emoji: "🔒", title: "Private", text: "Your details are saved to your own account." },
      { emoji: "👨‍👩‍👧", title: "Ask a grown-up", text: "If you are young, fill this in together with a parent." },
      { emoji: "✏️", title: "Change anytime", text: "You can edit or clear these details whenever you like." },
    ],
  },
  "/feedback": {
    ...OCEAN,
    stickers: ["💌", "💬", "💛", "✍️", "🌈", "⭐"],
    says: "I'm all ears. Well, all feathers!",
    extras: [
      { emoji: "🦉", title: "Owl fact", text: "A group of owls is called a parliament." },
      { emoji: "💡", title: "Big ideas", text: "What one thing would you add to make this more fun?" },
      { emoji: "🙌", title: "Thank you", text: "Every note helps make this better for other students." },
    ],
  },
};
