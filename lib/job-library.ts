/**
 * Careers across many fields, given to the AI so it thinks beyond the few best-known jobs.
 * It is a starting point, not a limit: Ollie may suggest jobs that are not listed.
 * To add a job, type it into the field it belongs to, separated by commas.
 */
export const FIELDS = {
  "Health and medicine":
    "Doctor, Surgeon, Nurse, Dentist, Pharmacist, Physiotherapist, Occupational Therapist, Speech Therapist, Radiographer, Paramedic, Midwife, Optometrist, Dietitian, Psychologist, Psychiatrist, Counsellor, Ayurveda Doctor, Medical Lab Technician, Prosthetics Maker, Public Health Officer, Epidemiologist, Hospital Manager",
  "Animals and nature":
    "Veterinarian, Zookeeper, Wildlife Biologist, Marine Biologist, Animal Trainer, Park Ranger, Forest Officer, Conservation Scientist, Pet Groomer, Beekeeper, Bird Researcher, Animal Rescue Worker, Aquarium Keeper, Wildlife Photographer",
  "Farming and food growing":
    "Farmer, Agricultural Scientist, Horticulturist, Dairy Technologist, Fisheries Scientist, Soil Scientist, Agri-tech Engineer, Organic Farming Expert, Landscape Gardener, Plant Breeder",
  "Science and research":
    "Physicist, Chemist, Biologist, Geneticist, Microbiologist, Biotechnologist, Mathematician, Statistician, Geologist, Oceanographer, Meteorologist, Astronomer, Astrophysicist, Archaeologist, Neuroscientist, Forensic Scientist, Materials Scientist, Research Scientist",
  "Space and flight":
    "Astronaut, Pilot, Helicopter Pilot, Drone Pilot, Air Traffic Controller, Aerospace Engineer, Aircraft Maintenance Engineer, Satellite Engineer, Space Scientist, Mission Controller, Cabin Crew Member, Airport Manager",
  "Computers and technology":
    "Software Developer, App Developer, Web Developer, Data Scientist, AI Engineer, Machine Learning Researcher, Cybersecurity Expert, Ethical Hacker, Cloud Engineer, Network Engineer, Database Administrator, Game Developer, AR and VR Developer, UX Designer, Product Manager, IT Support Specialist, Software Tester, Chip Designer, Robotics Programmer",
  Engineering:
    "Civil Engineer, Mechanical Engineer, Electrical Engineer, Electronics Engineer, Chemical Engineer, Robotics Engineer, Automobile Engineer, Biomedical Engineer, Environmental Engineer, Renewable Energy Engineer, Mining Engineer, Petroleum Engineer, Industrial Engineer, Marine Engineer, Nuclear Engineer, Railway Engineer",
  "Building and design of places":
    "Architect, Interior Designer, Urban Planner, Landscape Architect, Construction Manager, Surveyor, Quantity Surveyor, Heritage Conservator, Map Maker",
  "Skilled trades":
    "Electrician, Plumber, Carpenter, Welder, Mechanic, Machinist, Solar Panel Installer, Furniture Maker, Mason, Painter and Decorator, CNC Operator, Elevator Technician, Watchmaker, 3D Printing Technician",
  "Art and design":
    "Artist, Illustrator, Graphic Designer, Animator, Fashion Designer, Textile Designer, Jewellery Designer, Product Designer, Toy Designer, Car Designer, Sculptor, Potter, Comic Artist, Visual Effects Artist, Art Director, Museum Curator, Art Therapist, Makeup Artist",
  "Film, media and writing":
    "Author, Poet, Journalist, News Anchor, Editor, Screenwriter, Film Director, Film Producer, Cinematographer, Video Editor, Photographer, Sound Designer, Radio Jockey, Podcaster, Content Creator, Translator, Interpreter, Librarian, Publisher",
  "Music, dance and theatre":
    "Singer, Musician, Music Composer, Music Producer, Dancer, Choreographer, Actor, Theatre Director, Voice Artist, Stage Designer, Lighting Designer, Instrument Maker, Music Teacher, Music Therapist, Magician",
  "Games and entertainment":
    "Game Designer, Game Artist, Esports Player, Esports Coach, Theme Park Designer, Event Planner, Toy Maker, Puzzle Designer",
  "Sports and fitness":
    "Professional Athlete, Cricketer, Footballer, Sports Coach, Fitness Trainer, Yoga Instructor, Sports Scientist, Sports Doctor, Referee, Sports Commentator, Sports Analyst, Sports Manager, Adventure Guide, Mountaineering Instructor, Swimming Coach",
  "Teaching and learning":
    "Teacher, Early Childhood Educator, Special Educator, Professor, School Principal, Curriculum Designer, Education Technology Designer, Career Counsellor, Corporate Trainer",
  "Helping people and communities":
    "Social Worker, NGO Leader, Community Organiser, Child Welfare Officer, Disability Support Worker, Humanitarian Aid Worker, Development Researcher, Fundraiser",
  "Law and justice":
    "Lawyer, Judge, Public Prosecutor, Legal Advisor, Patent Attorney, Cyber Law Expert, Human Rights Advocate, Mediator, Criminologist",
  "Government and public service":
    "Civil Services Officer, Diplomat, Elected Representative, Policy Analyst, Tax Officer, District Administrator, Urban Local Body Officer, Foreign Service Officer, Election Officer",
  "Defence, police and safety":
    "Army Officer, Navy Officer, Air Force Officer, Fighter Pilot, Police Officer, Detective, Firefighter, Coast Guard Officer, Disaster Response Officer, Border Security Officer, Lifeguard, Safety Inspector, Intelligence Analyst",
  "Business and money":
    "Entrepreneur, Business Manager, Chartered Accountant, Banker, Financial Analyst, Investment Analyst, Actuary, Economist, Auditor, Insurance Advisor, Marketing Manager, Advertising Creative, Salesperson, Human Resources Manager, Management Consultant, Supply Chain Manager, E-commerce Manager, Public Relations Officer",
  "Food and hospitality":
    "Chef, Pastry Chef, Baker, Food Scientist, Food Stylist, Restaurant Owner, Hotel Manager, Chocolatier, Tea Taster, Barista, Nutrition Coach",
  "Travel and transport":
    "Travel Planner, Tour Guide, Merchant Navy Officer, Ship Captain, Train Driver, Logistics Manager, Cruise Director, Travel Writer, Port Manager",
  "Environment and energy":
    "Environmental Scientist, Climate Scientist, Sustainability Consultant, Water Resource Specialist, Waste Management Expert, Wind Turbine Technician, Ecologist, Energy Auditor",
  "Beauty and style": "Hair Stylist, Cosmetologist, Fashion Stylist, Fashion Model, Perfume Maker, Image Consultant",
} satisfies Record<string, string>;

export const JOB_COUNT = Object.values(FIELDS).reduce((n, jobs) => n + jobs.split(", ").length, 0);

/** The library as text for a prompt, one field per line. */
export const JOB_LIBRARY = Object.entries(FIELDS)
  .map(([field, jobs]) => `${field}: ${jobs}`)
  .join("\n");

/** How the AI should use the library, shared by the chat and the quiz matching. */
export const JOB_LIBRARY_RULES = `You know the whole world of work. Below is a library of careers by field. Use it to think widely; you may also suggest real careers that are not in it.
When suggesting several careers:
- Consider every field before choosing, then pick the ones that truly fit what this student told you.
- Do not default to the same popular jobs. Include at least one less-known career they may never have heard of.
- Spread them across different fields, unless the student asks about one field.

Career library:
${JOB_LIBRARY}`;
