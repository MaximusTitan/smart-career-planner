import { FIELDS } from "./job-library";

/**
 * Real people who did well, for each field of work. Every line is a well-known fact: Ollie is told
 * to use these and never to invent stories about people. Each reads as "<name> <what they did>."
 */
const ROLE_MODELS: Record<keyof typeof FIELDS, [name: string, did: string][]> = {
  "Health and medicine": [
    ["Dr Devi Shetty", "is a heart surgeon who worked to make heart operations affordable"],
    ["Florence Nightingale", "shaped modern nursing"],
    ["Dr Anandibai Joshee", "was one of the first Indian women to qualify as a doctor in Western medicine"],
  ],
  "Animals and nature": [
    ["Jane Goodall", "spent many years studying wild chimpanzees"],
    ["Dr Salim Ali", "studied birds so well that he is called the Birdman of India"],
    ["Sylvia Earle", "is a marine biologist and a famous ocean explorer"],
  ],
  "Farming and food growing": [
    ["Dr M. S. Swaminathan", "helped lead India's Green Revolution, growing far more food"],
    ["Dr Verghese Kurien", "led the White Revolution that made India a great milk producer"],
    ["George Washington Carver", "was a scientist who helped farmers and found many uses for peanuts"],
  ],
  "Science and research": [
    ["Sir C. V. Raman", "won the Nobel Prize in Physics for his work on light"],
    ["Marie Curie", "won two Nobel Prizes for science"],
    ["Srinivasa Ramanujan", "taught himself much of his amazing mathematics"],
  ],
  "Space and flight": [
    ["Kalpana Chawla", "was the first woman of Indian origin to fly into space"],
    ["Rakesh Sharma", "was the first Indian to travel into space"],
    ["Sarla Thakral", "was one of the first Indian women to fly an aircraft"],
  ],
  "Computers and technology": [
    ["Ada Lovelace", "wrote what is often called the first computer program"],
    ["Tim Berners-Lee", "invented the World Wide Web"],
    ["Sundar Pichai", "grew up in Chennai and became the head of Google"],
  ],
  Engineering: [
    ["Sir M. Visvesvaraya", "was such a great engineer that India marks Engineers' Day on his birthday"],
    ["E. Sreedharan", "led the building of the Delhi Metro and is called the Metro Man"],
    ["Dr Tessy Thomas", "is a scientist who led India's Agni-IV missile project"],
  ],
  "Building and design of places": [
    ["B. V. Doshi", "was the first Indian architect to win the Pritzker Prize"],
    ["Zaha Hadid", "was the first woman to win the Pritzker Prize for architecture"],
    ["Laurie Baker", "designed beautiful low-cost buildings in Kerala"],
  ],
  "Skilled trades": [
    ["John Harrison", "was a carpenter who built clocks that helped sailors find their way"],
    ["Thomas Chippendale", "made furniture so fine that his name is still famous"],
    ["Lewis Latimer", "was a draughtsman and inventor who improved the light bulb"],
  ],
  "Art and design": [
    ["Raja Ravi Varma", "is one of India's most famous painters"],
    ["Amrita Sher-Gil", "was a pioneer of modern Indian painting"],
    ["Jony Ive", "led the design of the iPhone's look"],
  ],
  "Film, media and writing": [
    ["Satyajit Ray", "made films loved around the world and received an honorary Oscar"],
    ["R. K. Narayan", "wrote the stories set in the town of Malgudi"],
    ["Ruskin Bond", "has written stories that generations of children love"],
  ],
  "Music, dance and theatre": [
    ["A. R. Rahman", "is a composer who won two Oscars"],
    ["Lata Mangeshkar", "sang songs that were loved for generations"],
    ["Rukmini Devi Arundale", "helped bring new life to Bharatanatyam dance"],
  ],
  "Games and entertainment": [
    ["Shigeru Miyamoto", "created the Super Mario games"],
    ["Walt Disney", "created Mickey Mouse with his team and opened Disneyland"],
    ["Roberta Williams", "was a pioneer of adventure video games"],
  ],
  "Sports and fitness": [
    ["Sachin Tendulkar", "scored one hundred international centuries in cricket"],
    ["P. V. Sindhu", "won two Olympic medals in badminton"],
    ["Mary Kom", "became boxing world champion six times"],
    ["Neeraj Chopra", "won Olympic gold in the javelin"],
  ],
  "Teaching and learning": [
    ["Savitribai Phule", "was a pioneering teacher who opened schools for girls"],
    ["Dr S. Radhakrishnan", "was a teacher whose birthday India celebrates as Teachers' Day"],
    ["Anne Sullivan", "taught Helen Keller, who could not see or hear"],
  ],
  "Helping people and communities": [
    ["Mother Teresa", "spent her life caring for people in great need"],
    ["Kailash Satyarthi", "won the Nobel Peace Prize for protecting children"],
    ["Baba Amte", "cared for people with leprosy and helped them live with dignity"],
  ],
  "Law and justice": [
    ["Dr B. R. Ambedkar", "was the chief architect of India's Constitution"],
    ["Cornelia Sorabji", "was the first woman to practise law in India"],
    ["Justice Fathima Beevi", "was the first woman judge of India's Supreme Court"],
  ],
  "Government and public service": [
    ["Sardar Vallabhbhai Patel", "brought hundreds of princely states together into India"],
    ["Dr A. P. J. Abdul Kalam", "was a scientist who became President of India"],
    ["T. N. Seshan", "worked to make India's elections fairer"],
  ],
  "Defence, police and safety": [
    ["Field Marshal Sam Manekshaw", "was India's first field marshal"],
    ["Kiran Bedi", "was the first woman to join the Indian Police Service as an officer"],
    ["Avani Chaturvedi", "became one of India's first women fighter pilots"],
  ],
  "Business and money": [
    ["J. R. D. Tata", "built up great Indian companies and was India's first licensed pilot"],
    ["Kiran Mazumdar-Shaw", "started the science company Biocon"],
    ["Falguni Nayar", "started the company Nykaa"],
  ],
  "Food and hospitality": [
    ["Sanjeev Kapoor", "is a chef who brought cooking shows into Indian homes"],
    ["Vikas Khanna", "is an Indian chef whose restaurant earned a Michelin star"],
    ["Julia Child", "taught many people to cook through her books and television"],
  ],
  "Travel and transport": [
    ["Surekha Yadav", "became India's first woman train driver"],
    ["Captain Radhika Menon", "became the first woman captain in India's merchant navy"],
    ["Ibn Battuta", "travelled across much of the world centuries ago and wrote about it"],
  ],
  "Environment and energy": [
    ["Jadav Payeng", "planted trees until they became a forest, and is called the Forest Man of India"],
    ["Sunderlal Bahuguna", "helped lead the Chipko movement to protect trees"],
    ["Wangari Maathai", "won the Nobel Peace Prize for her tree-planting work"],
  ],
  "Beauty and style": [
    ["Shahnaz Husain", "built a famous business in herbal beauty care"],
    ["Vidal Sassoon", "changed the way hair is cut and styled"],
  ],
};

/** The list as text for a prompt, one field per line. */
export const ROLE_MODEL_TEXT = Object.entries(ROLE_MODELS)
  .map(([field, people]) => `${field}: ${people.map(([name, did]) => `${name} ${did}`).join("; ")}.`)
  .join("\n");

/** A sentence about someone who did well in the same line of work, or null if the job isn't listed. */
export function roleModelFor(career: string, pick = 0) {
  const wanted = career.trim().toLowerCase();
  const found = Object.entries(FIELDS).find(([, jobs]) =>
    jobs
      .toLowerCase()
      .split(", ")
      .some((job) => job === wanted || wanted.includes(job)),
  );
  if (!found) return null;
  const people = ROLE_MODELS[found[0] as keyof typeof FIELDS];
  const [name, did] = people[pick % people.length];
  return `${name} ${did}.`;
}
