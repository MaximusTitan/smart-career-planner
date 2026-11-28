/** Real books that help with thinking about careers. Ollie suggests only these, so none are made up. */
const BOOKS = [
  { from: 1, to: 4, title: "What Do People Do All Day?", by: "Richard Scarry", about: "lots of jobs in pictures" },
  { from: 1, to: 4, title: "Rosie Revere, Engineer", by: "Andrea Beaty", about: "a girl who invents and keeps trying" },
  { from: 1, to: 4, title: "Ada Twist, Scientist", by: "Andrea Beaty", about: "asking questions like a scientist" },
  { from: 1, to: 5, title: "What Do You Do With an Idea?", by: "Kobi Yamada", about: "believing in your idea" },
  { from: 1, to: 6, title: "Oh, the Places You'll Go!", by: "Dr. Seuss", about: "the adventures ahead of you" },
  {
    from: 3,
    to: 7,
    title: "The Girl Who Thought in Pictures",
    by: "Julia Finley Mosca",
    about: "how Temple Grandin became a scientist",
  },
  {
    from: 5,
    to: 9,
    title: "Hidden Figures (Young Readers' Edition)",
    by: "Margot Lee Shetterly",
    about: "the women whose maths helped space flights",
  },
  { from: 6, to: 12, title: "Wings of Fire", by: "A. P. J. Abdul Kalam", about: "his journey to becoming a scientist" },
  {
    from: 7,
    to: 12,
    title: "The 7 Habits of Highly Effective Teens",
    by: "Sean Covey",
    about: "building habits and setting goals",
  },
  {
    from: 7,
    to: 12,
    title: "Ikigai for Teens",
    by: "Héctor García and Francesc Miralles",
    about: "finding what gives you purpose",
  },
  {
    from: 8,
    to: 12,
    title: "What Color Is Your Parachute? for Teens",
    by: "Carol Christen and Richard N. Bolles",
    about: "matching your strengths to careers",
  },
  {
    from: 10,
    to: 12,
    title: "Designing Your Life",
    by: "Bill Burnett and Dave Evans",
    about: "trying out ideas to plan your future",
  },
];

/** The books that suit a grade, as lines for a prompt. With no grade known, all of them with their grades. */
export function booksFor(grade: number | null | undefined) {
  return BOOKS.filter((b) => !grade || (grade >= b.from && grade <= b.to))
    .map((b) => `"${b.title}" by ${b.by}: ${b.about}${grade ? "" : ` (Grades ${b.from} to ${b.to})`}`)
    .join("\n");
}
