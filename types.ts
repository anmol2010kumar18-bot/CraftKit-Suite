/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ProjectType {
  id: string;
  title: string;
  technologies: string;
  description: string;
  link?: string;
}

export interface EducationType {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  gpa: string;
  startYear: string;
  endYear: string;
  location: string;
}

export interface ExperienceType {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string; // or "Present"
  description: string;
}

export interface SkillCategory {
  id: string;
  categoryName: string; // e.g. "Languages", "Frameworks"
  skills: string; // comma-separated
}

export interface ResumeData {
  personalInfo: {
    fullName: string;
    jobTitle: string; // e.g. "Software Engineering Fresher"
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    github: string;
    portfolio: string;
    summary: string;
  };
  education: EducationType[];
  projects: ProjectType[];
  experience: ExperienceType[]; // Internships, Freelance, Club activities
  skills: SkillCategory[];
  certifications: string[]; // List of links or descriptions
  achievements: string[]; // Key extracurriculars / competitive programming achievements
}

export type DesignTemplateId = 'modern' | 'tech_mono' | 'executive' | 'bento';

export interface ResumeDesignConfig {
  templateId: DesignTemplateId;
  themeColor: string; // hex or tailwind text/bg values
  fontFamily: 'font-sans' | 'font-serif' | 'font-mono' | 'font-display';
  fontSize: 'xs' | 'sm' | 'base'; // dense vs loose
  lineDensity: 'tight' | 'normal' | 'relaxed';
}

export interface CruncherFile {
  id: string;
  name: string;
  size: number; // bytes
  pageCount?: number;
  fileBytes: Uint8Array;
  objectUrl: string;
}
