// Central content for the landing page.
// Icons come from `react-icons` (already a dependency) so no remote PNGs are
// needed for the feature/step sections.
import { RiUserCommunityFill, RiMiniProgramLine } from 'react-icons/ri'
import { FaSearch } from 'react-icons/fa'
import { PiPathFill } from 'react-icons/pi'
import { MdSecurity } from 'react-icons/md'
import { SiImessage } from 'react-icons/si'

export const features = [
  { Icon: RiUserCommunityFill, title: 'Community Sharing', desc: 'Share code snippets, projects, and solutions with peers.' },
  { Icon: FaSearch, title: 'Smart Search & Filter', desc: 'Find questions, solutions, or code snippets quickly.' },
  { Icon: PiPathFill, title: 'Personalized Learning Path', desc: 'Start with your favorite tech stack.' },
  { Icon: RiMiniProgramLine, title: 'Multi-Language Support', desc: 'Work with multiple programming languages seamlessly.' },
  { Icon: MdSecurity, title: 'Secure & Reliable', desc: 'Top-notch safety for your data.' },
  { Icon: SiImessage, title: 'DM & Collaboration', desc: 'Connect with other users, discuss solutions, and collaborate on projects.' },
]

export const stacks = [
  { icon: 'https://img.icons8.com/fluency/96/java-coffee-cup-logo.png', name: 'JAVA', desc: 'Master Java by learning with the community — solve backend challenges, share snippets, and build real-world applications together.' },
  { icon: 'https://img.icons8.com/fluency/96/javascript.png', name: 'JAVASCRIPT', desc: 'Collaborate and grow with JavaScript — share snippets, solve real frontend challenges, and build interactive web experiences.' },
  { icon: 'https://img.icons8.com/fluency/96/python.png', name: 'PYTHON', desc: 'Master Python faster with shared solutions, community tips, and real discussions from fellow developers.' },
  { icon: 'https://img.icons8.com/office/96/react.png', name: 'REACT', desc: 'Master React hooks, components, and state logic with help from developers solving the same UI challenges as you.' },
  { icon: 'https://img.icons8.com/color/96/nodejs.png', name: 'NODE.JS', desc: 'Build scalable backends with Node.js — share API logic, debug servers together, and learn through real community examples.' },
  { icon: 'https://img.icons8.com/fluency/96/html-5.png', name: 'HTML + CSS', desc: 'Learn HTML and CSS by building structured layouts, responsive designs, and clean user interfaces with community examples.' },
]

// How It Works — reused from the 5-step flow written in About.jsx.
export const steps = [
  { title: 'Choose Your Language', desc: 'Start by picking any programming language or tech stack you want to grow in.' },
  { title: 'Access Curated Resources', desc: 'Explore quick guides, examples, and community-vetted tips tailored to your stack.' },
  { title: 'Collaborate & Share', desc: 'Discuss snippets, share insights, and solve real problems alongside other developers.' },
  { title: 'Build Your Knowledge', desc: 'Follow structured learning paths and improve through hands-on practice.' },
  { title: 'Grow With the Community', desc: 'Contribute to language hubs and grow your reputation as you help others.' },
]

// TODO: Replace these illustrative stats with real metrics once available.
export const trustStats = [
  { end: 12, suffix: '+', label: 'Languages supported' },
  { end: 5000, suffix: '+', label: 'Developers learning' },
  { end: 18000, suffix: '+', label: 'Snippets shared' },
  { end: 99, suffix: '%', label: 'Would recommend' },
]

// TODO: Replace with real testimonials (name, role, photo, quote, consent).
// Avatars are generated placeholders (ui-avatars) so no fake faces are implied.
export const testimonials = [
  {
    quote: 'LangNest is where I finally stopped getting stuck alone. I post a doubt and get real answers from devs who have shipped the same thing.',
    name: 'Sample User',
    role: 'Frontend Developer',
    avatar: 'https://ui-avatars.com/api/?name=Sample+User&background=66c2dd&color=010336&bold=true',
  },
  {
    quote: 'The language-centric hubs make it easy to go deep on one stack at a time. The curated snippets saved me hours every week.',
    name: 'Sample User',
    role: 'MERN Stack Engineer',
    avatar: 'https://ui-avatars.com/api/?name=Dev+Two&background=7c83fd&color=010336&bold=true',
  },
  {
    quote: 'As a student, learning with a community instead of a tutorial wall changed everything. I build faster and actually understand why.',
    name: 'Sample User',
    role: 'CS Student',
    avatar: 'https://ui-avatars.com/api/?name=Learner+Three&background=4f46e5&color=ffffff&bold=true',
  },
]
