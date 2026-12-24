// Club roster, events, workshops, and announcements.
// Every lead and co-lead supports an individual `linkedin` (and optional `github`) URL.
import gitWorkshop from '../assets/IMG_1611.jpg';
import dsa1 from '../assets/DSA_SPRINT.png';
import dsa2 from '../assets/DSA_SPRINT2.png';
import community from '../assets/COMMUNITY.png';
import midnight from '../assets/Midnight.jpeg';

export const clubLead = {
  name: 'Kalpesh Parashar',
  title: 'President, SDC VITB',
  description:
    'The absolute carry of the club. They keep the whole SDC ship from crashing when the rest of us are lost in the sauce debugging. Basically, the mastermind calling the big shots. He built our last website btw :}',
  linkedin: 'https://www.linkedin.com/in/kalpesh-parashar/',
  photo: null,
};

export const clubVP = {
  name: 'Ananya Rajesh Pandey',
  title: 'Vice-President, SDC VITB',
  description:
    "The President's right hand. They're the one who makes sure our crazy ideas can actually scale without breaking production. Whenever we need to figure out how to actually execute a massive plan, they're on it.",
  linkedin: 'https://www.linkedin.com/in/ananyapandey333/',
  photo: null,
};

export const clubGS = {
  name: 'Daksh Rathore',
  title: 'General Secretary, SDC VITB',
  description:
    "The one who actually knows what's going on. While the tech team is arguing about logic and frameworks, they're out here dodging the administrative bullets and handling all the paperwork so the club stays alive and running.",
  linkedin: 'https://www.linkedin.com/in/dakshrathore2021341327/',
  photo: null,
};

export const clubOperations = {
  name: 'Sejal',
  title: 'Operations Lead, SDC VITB',
  description:
    "The absolute GOAT behind the scenes. Whenever we host a session or an event, they're the one managing the pure chaos of logistics so everything runs flawlessly on the outside.",
  linkedin: 'https://www.linkedin.com/in/sejalmishra08/',
  photo: null,
};

export const panel = [clubLead, clubVP, clubGS, clubOperations];

// Departments with individual LinkedIn links for every lead and co-lead.
// Swap any placeholder `linkedin` URL below for the member's exact profile slug.
export const departments = [
  {
    name: 'Technical',
    blurb: 'Runs the workshops, builds club projects, and keeps everyone shipping code.',
    lead: 'Saksham Raut',
    linkedin: 'https://www.linkedin.com/in/saksham-raut-11b10b377/',
    coleads: [
      {
        name: 'Tathagato Chatterjee',
        linkedin: 'https://www.linkedin.com/in/tathagato-chatterjee/',
      },
    ],
  },
  {
    name: 'PR',
    blurb: 'Handles outreach, sponsorships, and partnerships across campus and beyond.',
    lead: 'Abhyansh Sharma',
    linkedin: 'https://www.linkedin.com/in/abhyansh-balbhadra-a82454396/',
    coleads: [
      {
        name: 'Nafisa',
        linkedin: 'https://www.linkedin.com/in/nafisa-151b31398/',
      },
      {
        name: 'Shivansh Sharma',
        linkedin: 'https://www.linkedin.com/in/shivansh-sharma-8325bb370/',
      },
    ],
  },
  {
    name: 'Social Media',
    blurb: 'Keeps the club’s feeds alive with recaps, reels, and announcements.',
    lead: 'Aarav Sharma',
    linkedin: 'https://www.linkedin.com/in/aarav-sharma-8957693a0/',
    coleads: [],
  },
  {
    name: 'Design',
    blurb: 'Owns the visual identity — posters, slides, and the brand system.',
    lead: 'MT Akash Ayappa',
    linkedin: 'https://www.linkedin.com/in/mtakashayyappa/',
    coleads: [],
  },
  {
    name: 'Videography',
    blurb: 'Films and edits everything from workshop recaps to hype reels.',
    lead: 'Vedant',
    linkedin: 'https://www.linkedin.com/company/sdcvitb/',
    coleads: [],
  },
  {
    name: 'Event Management',
    blurb: 'Coordinates venues, schedules, and run-of-show execution for every flagship event.',
    lead: 'Siddhi',
    linkedin: 'https://www.linkedin.com/in/siddhi-daga/',
    coleads: [
      {
        name: 'Paras',
        linkedin: 'https://www.linkedin.com/company/sdcvitb/',
      },
      {
        name: 'Ashish',
        linkedin: 'https://www.linkedin.com/in/aashish-prasad-80b544380/',
      },
    ],
  },
];

// Helper to normalize co-lead entries (supports string or { name, linkedin, github } objects).
export function normalizeColeads(dept) {
  const raw = [dept.coleads, dept.colead, dept.colead_2].flat().filter(Boolean);
  return raw
    .map((entry) => {
      if (typeof entry === 'string') {
        const name = entry.trim();
        return name ? { name, role: 'Co-lead', linkedin: '', github: '' } : null;
      }
      const name = String(entry.name || '').trim();
      if (!name) return null;
      return {
        name,
        role: 'Co-lead',
        linkedin: entry.linkedin || '',
        github: entry.github || '',
      };
    })
    .filter(Boolean);
}

export const eventPhotos = [
  { title: 'Git Collaboration Workshop', image: gitWorkshop, accent: '#7c3aed' },
  { title: 'DSA Sprint — Session 1', image: dsa1, accent: '#8b5cf6' },
  { title: 'DSA Sprint — Session 2', image: dsa2, accent: '#a855f7' },
  { title: 'Community Meetup', image: community, accent: '#a950fd' },
  { title: 'Midnight IUI #001', image: midnight, accent: '#c07ffd' },
];

export const workshops = [
  {
    title: 'Git Essentials',
    sessions: 1,
    summary:
      'Git fundamentals, commit history, branching strategies, and collaborative workflows for developers.',
    highlights: ['Repository setup', 'Branching & merging', 'Pull request etiquette', 'Resolving merge conflicts'],
  },
  {
    title: 'DSA Mastery Series',
    sessions: '3–4',
    summary:
      'A multi-session pathway through data structures, algorithmic thinking, performance analysis, and competitive coding.',
    highlights: ['Arrays & strings', 'Trees & graphs', 'Dynamic programming', 'Problem-solving frameworks'],
  },
  {
    title: 'LangChain + LangGraph',
    sessions: 1,
    summary:
      'A modern AI workshop exploring conversational chains, knowledge-graph integration, and building intelligent dev tools.',
    highlights: ['Language chains', 'Knowledge graphs', 'Prompt engineering', 'Agentic workflows'],
  },
];

export const stats = [
  { value: '06', label: 'Departments' },
  { value: '03', label: 'Workshop tracks' },
  { value: '06', label: 'Sessions run' },
];

export const features = [
  {
    title: 'Workshops that stick',
    body: 'Git, DSA, and applied AI — taught by students who’ve actually shipped, with exercises you do rather than watch.',
  },
  {
    title: 'Projects, not just theory',
    body: 'You leave with something in your GitHub: real repositories, code review, and pull requests that got merged.',
  },
  {
    title: 'A room full of builders',
    body: 'Hackathons, tech talks, and late-night debugging with people who genuinely want you to get better.',
  },
];

export const navItems = [
  { to: '/', label: 'Home' },
  { to: '/events', label: 'Events' },
  { to: '/workshops', label: 'Workshops' },
  { to: '/departments', label: 'Departments' },
  { to: '/panel', label: 'Panel' },
];

export const upcomingEvent = {
  active: false,
  badge: 'Dates Dropping Soon',
  title: 'Event Coming Soon',
  message: 'Something big is cooking, stay tuned devs!!',
  detail: 'We are cooking something delicious, stay tuned',
  ctaLabel: 'Follow for updates',
  ctaHref: 'https://www.instagram.com/sdcvitb/',
};