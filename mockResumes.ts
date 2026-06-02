/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ResumeData } from '../types';

export const techFresherTemplate: ResumeData = {
  personalInfo: {
    fullName: "Alex Rivera",
    jobTitle: "Associate Software Engineer",
    email: "alex.rivera@email.com",
    phone: "+1 (555) 342-9988",
    location: "San Francisco, CA",
    linkedin: "linkedin.com/in/alex-rivera-dev",
    github: "github.com/alexrivera-tech",
    portfolio: "alexrivera.dev",
    summary: "Aspiring software engineering graduate with a solid foundation in algorithm design, full-stack web development, and cloud databases. Proven capability shown through 3 high-impact open-source web application projects. Eager to contribute clean code and rapid problem-solving skills to agile development squads."
  },
  education: [
    {
      id: "edu_1",
      institution: "State Tech University",
      degree: "Bachelor of Science",
      fieldOfStudy: "Computer Science & Engineering",
      gpa: "3.85 / 4.0",
      startYear: "2022",
      endYear: "2026",
      location: "Austin, TX"
    }
  ],
  projects: [
    {
      id: "proj_1",
      title: "DevStream: Real-time Collaborative Editor",
      technologies: "React, Node.js, WebSockets, Redis, Docker",
      description: "Engineered a collaborative code execution environment supporting syntax highlight and multi-user editing. Reduced database synchronization latency by 45% using Redis caching and event-driven architectures. Configured Docker images for instant sandboxed code compilation.",
      link: "devstream.demo.io"
    },
    {
      id: "proj_2",
      title: "SmartSpend: AI Financial Visualizer",
      technologies: "Next.js, Python, FastAPI, Recharts, Tailwind CSS",
      description: "Created a personal budgeting dashboard displaying parsed invoice text utilizing serverless microservices. Built interactive, responsive charts depicting expenditure curves with robust, accessible UI components.",
      link: "smartspend.app"
    }
  ],
  experience: [
    {
      id: "exp_1",
      company: "Innovate Labs Corp",
      role: "Software Engineering Intern",
      location: "Remote",
      startDate: "June 2025",
      endDate: "Sept 2025",
      description: "Collaborated on moving legacy monorepos to modular microservices. Authored over 40+ automated integrated test coverage cases in Jest, increasing codebase reliability marks by 15%. Supported frontend feature sprints using TypeScript and state-management controllers."
    }
  ],
  skills: [
    {
      id: "skill_1",
      categoryName: "Programming Languages",
      skills: "TypeScript, JavaScript, Python, Go, Java, SQL, C++"
    },
    {
      id: "skill_2",
      categoryName: "Frameworks & Databases",
      skills: "React, Next.js, Express, Node.js, Tailwind CSS, PostgreSQL, MongoDB, Redis"
    },
    {
      id: "skill_3",
      categoryName: "Tools & DevOps",
      skills: "Git, GitHub, Docker, AWS (S3/EC2), Vercel, Vite, Linux"
    }
  ],
  certifications: [
    "AWS Certified Cloud Practitioner (2025)",
    "Meta Front-End Developer Professional Certificate (2024)"
  ],
  achievements: [
    "1st Place Winner - State Varsity Hackathon 2025 (Out of 120 participating teams)",
    "Contributed 25+ merged patches to community-maintained Vite project tools"
  ]
};

export const businessFresherTemplate: ResumeData = {
  personalInfo: {
    fullName: "Elena Bennett",
    jobTitle: "Business & Growth Associate",
    email: "elena.bennett@email.com",
    phone: "+1 (555) 762-1144",
    location: "New York, NY",
    linkedin: "linkedin.com/in/elena-bennett-growth",
    github: "",
    portfolio: "elenabennett.cargo.site",
    summary: "Energetic and analysis-driven Business Administration graduate specializing in digital growth strategy, brand positioning, and consumer analytics. Armed with internship experience managing high-budget marketing cycles and building analytical reporting dashboards. Proficient in SEO metrics and quantitative modeling."
  },
  education: [
    {
      id: "edu_1",
      institution: "Metropolitan Business School",
      degree: "Bachelor of Business Administration (BBA)",
      fieldOfStudy: "Marketing & Strategy Analytics",
      gpa: "3.91 / 4.0",
      startYear: "2022",
      endYear: "2026",
      location: "New York, NY"
    }
  ],
  projects: [
    {
      id: "proj_1",
      title: "LocalEats Brand Launch Campaign",
      technologies: "Google Analytics, Figma, Meta Ads, Mailchimp",
      description: "Formulated a localized launch playbook for an organic meal subscription start-up. Achieved an acquisition rate of 1,200+ active subscribers in the first month using highly targeted organic visual social streams and key micro-influencer relationships.",
      link: ""
    },
    {
      id: "proj_2",
      title: "Consumer Churn Regression Analysis",
      technologies: "R, Tableau, Excel (VBA)",
      description: "Analyzed 4,000+ consumer survey touchpoints to evaluate churn indicators. Modeled a user retention roadmap that suggested onboarding flow refinements, resulting in custom pilot trials tracking 20% higher conversion markers."
    }
  ],
  experience: [
    {
      id: "exp_1",
      company: "Vanguard Marketing Group",
      role: "Digital Marketing Intern",
      location: "New York, NY",
      startDate: "May 2025",
      endDate: "Aug 2025",
      description: "Co-authored 12 copy campaigns generating over 150k targeted social reach points. Monitored, grouped, and reported weekly SEO KPI funnels to principal stakeholders. Programmed automation scripts for email list hygiene practices."
    }
  ],
  skills: [
    {
      id: "skill_1",
      categoryName: "Business & Analytical Tools",
      skills: "Google Analytics, Tableau, MS Excel (VBA-level), R Studio, SPSS Suite, Salesforce CRM"
    },
    {
      id: "skill_2",
      categoryName: "Growth & Channels",
      skills: "Search Engine Optimization (SEO), SEM, Meta Business Ads Platform, Email Funneling, Content Strategy"
    },
    {
      id: "skill_3",
      categoryName: "Soft Skills",
      skills: "Strategic Communication, Agile Collaboration, Client Pitching, Project Coordination, Data-Driven Copywriting"
    }
  ],
  certifications: [
    "Google Analytics Individual Qualification (IQ) (2025)",
    "HubSpot Inbound Marketing Certified (2024)"
  ],
  achievements: [
    "Dean's Honor Roll recipient for 6 consecutive academic terms",
    "President of the Academic Marketing Club - coordinated nationwide lecture cycles hosting 500+ active student visitors"
  ]
};

export const designFresherTemplate: ResumeData = {
  personalInfo: {
    fullName: "Jordan Lee",
    jobTitle: "Junior Product Designer",
    email: "jordan.lee@design.io",
    phone: "+1 (555) 912-4411",
    location: "Seattle, WA",
    linkedin: "linkedin.com/in/jordanleedesigns",
    github: "github.com/jordanleedesign",
    portfolio: "jordanlee.studio",
    summary: "Detail-obsessed Junior Product Designer with skills crafting structured wireframes, semantic design systems, and rich micro-interactions. Merges qualitative research methods with advanced typography scales to design accessible user interfaces. Experienced delivering agile mobile wireframes."
  },
  education: [
    {
      id: "edu_1",
      institution: "Seattle School of Design",
      degree: "Bachelor of Fine Arts (BFA)",
      fieldOfStudy: "Interaction Design & Modern Typography",
      gpa: "3.78 / 4.0",
      startYear: "2022",
      endYear: "2026",
      location: "Seattle, WA"
    }
  ],
  projects: [
    {
      id: "proj_1",
      title: "Orbit: Civic Travel Mobile App",
      technologies: "Figma, Prototyping, Usability Testing, Adobe Illustrator",
      description: "Conducted user research studies with 15 commuters to identify pain-points in local transit app schedules. Created unified interface assets and interactive Figma flows, which achieved an accessibility rating check of 98% in user metrics testing.",
      link: "jordanlee.studio/orbit"
    },
    {
      id: "proj_2",
      title: "EcoSwap: Sustainable Barter Platform",
      technologies: "Figma Design Systems, Tailwind CSS, Notion",
      description: "Devised a comprehensive design guide containing 120+ adaptive UI elements, custom-styled dark theme tokens, and semantic layout margins. Built modern responsive dashboard templates capturing unique bento visual style guides.",
      link: "ecoswap.design"
    }
  ],
  experience: [
    {
      id: "exp_1",
      company: "Neon Pixel Studio",
      role: "Associate UX Design Intern",
      location: "Seattle, WA",
      startDate: "Jan 2025",
      endDate: "May 2025",
      description: "Created interactive high-fidelity templates for small-business client portfolios. Facilitated 5 weekly user feedback testing cycles, converting insights into wireframe adjustments. Audited color contrast specs to comply with WCAG 2.1 AAA directives."
    }
  ],
  skills: [
    {
      id: "skill_1",
      categoryName: "Design & UX Competencies",
      skills: "High-Fidelity Wireframing, Rapid Interaction Prototyping, Design Systems Architecture, Information Hierarchy, Web Content Accessibility Guidelines (WCAG)"
    },
    {
      id: "skill_2",
      categoryName: "Creative Software Suite",
      skills: "Figma (Advanced Auto-Layout), Adobe Creative Cloud (Illustrator, Photoshop, XD), Framer Studio, Webflow"
    },
    {
      id: "skill_3",
      categoryName: "Development Coding",
      skills: "HTML5, CSS3, Tailwind CSS Grid Structures, Markdown, Basics of React Component Trees"
    }
  ],
  certifications: [
    "Interaction Design Foundation (IxDF) Certified UX Designer (2025)",
    "W3C Web Accessibility Certification (2024)"
  ],
  achievements: [
    "Featured Project on Behance Editorial Highlights under Interaction & Web Craft",
    "Selected participant in the Annual Seattle Design Week Student Showcase"
  ]
};
