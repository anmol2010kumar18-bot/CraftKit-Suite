/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  User, 
  GraduationCap, 
  Briefcase, 
  FolderGit2, 
  Settings, 
  Award, 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  Sparkles,
  Link,
  PlusCircle,
  FileBadge2
} from 'lucide-react';
import { ResumeData, SkillCategory, ProjectType, EducationType, ExperienceType } from '../types';

interface ResumeFormProps {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
  onLoadPreset: (role: 'tech' | 'business' | 'design') => void;
  onImproveText: (section: string, fieldPath: string, text: string) => Promise<void>;
  improvingField: string | null;
}

const POPULAR_SKILLS = {
  tech: ['React', 'TypeScript', 'Node.js', 'Python', 'PostgreSQL', 'Docker', 'AWS', 'Git', 'Tailwind CSS', 'FastAPI'],
  business: ['Google Analytics', 'Tableau', 'SEO', 'MS Excel (Advanced)', 'Content Strategy', 'CRM Salesforce', 'Inbound Marketing'],
  design: ['Figma', 'Adobe Illustrator', 'Interaction Prototyping', 'Design Systems', 'Wireframing', 'UI Design', 'Framer']
};

export default function ResumeForm({ 
  data, 
  onChange, 
  onLoadPreset, 
  onImproveText,
  improvingField
}: ResumeFormProps) {
  const [activeSection, setActiveSection] = useState<string>('personal');

  const toggleSection = (section: string) => {
    setActiveSection(activeSection === section ? '' : section);
  };

  // Helper to change personal info
  const handlePersonalInfoChange = (field: keyof ResumeData['personalInfo'], value: string) => {
    onChange({
      ...data,
      personalInfo: {
        ...data.personalInfo,
        [field]: value
      }
    });
  };

  // General field updates
  const updateListField = <T,>(section: keyof ResumeData, index: number, field: keyof T, value: any) => {
    const newList = [...(data[section] as any[])];
    newList[index] = {
      ...newList[index],
      [field]: value
    };
    onChange({
      ...data,
      [section]: newList
    });
  };

  // Add items
  const addEducation = () => {
    const newItem: EducationType = {
      id: `edu_${Date.now()}`,
      institution: '',
      degree: '',
      fieldOfStudy: '',
      gpa: '',
      startYear: '',
      endYear: '',
      location: ''
    };
    onChange({ ...data, education: [...data.education, newItem] });
  };

  const addProject = () => {
    const newItem: ProjectType = {
      id: `proj_${Date.now()}`,
      title: '',
      technologies: '',
      description: '',
      link: ''
    };
    onChange({ ...data, projects: [...data.projects, newItem] });
  };

  const addExperience = () => {
    const newItem: ExperienceType = {
      id: `exp_${Date.now()}`,
      company: '',
      role: '',
      location: '',
      startDate: '',
      endDate: '',
      description: ''
    };
    onChange({ ...data, experience: [...data.experience, newItem] });
  };

  const addSkillCategory = () => {
    const newItem: SkillCategory = {
      id: `skill_${Date.now()}`,
      categoryName: '',
      skills: ''
    };
    onChange({ ...data, skills: [...data.skills, newItem] });
  };

  const removeListItem = (section: keyof ResumeData, index: number) => {
    const newList = [...(data[section] as any[])];
    newList.splice(index, 1);
    onChange({
      ...data,
      [section]: newList
    });
  };

  // String lists (Certifications, Achievements)
  const addStringItem = (field: 'certifications' | 'achievements') => {
    onChange({
      ...data,
      [field]: [...data[field], '']
    });
  };

  const updateStringItem = (field: 'certifications' | 'achievements', index: number, value: string) => {
    const newList = [...data[field]];
    newList[index] = value;
    onChange({
      ...data,
      [field]: newList
    });
  };

  const removeStringItem = (field: 'certifications' | 'achievements', index: number) => {
    const newList = [...data[field]];
    newList.splice(index, 1);
    onChange({
      ...data,
      [field]: newList
    });
  };

  // Click skill badge to append
  const handleAddSuggestedSkill = (skill: string) => {
    if (data.skills.length === 0) {
      onChange({
        ...data,
        skills: [{ id: 'skill_0', categoryName: 'Core Skills', skills: skill }]
      });
      return;
    }

    // Append to the first category
    const updatedSkills = [...data.skills];
    const firstCat = updatedSkills[0];
    const currentList = firstCat.skills ? firstCat.skills.split(',').map(s => s.trim()) : [];
    if (!currentList.includes(skill)) {
      currentList.push(skill);
      firstCat.skills = currentList.filter(Boolean).join(', ');
      onChange({
        ...data,
        skills: updatedSkills
      });
    }
  };

  return (
    <div className="flex flex-col gap-5 w-full bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-sm" id="resume_builder_form">
      {/* Title & Presets */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-zinc-100 mb-4">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 tracking-tight flex items-center gap-2">
              <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                <Settings className="w-5 h-5" />
              </span>
              Artisan Resume Builder
            </h2>
            <p className="text-xs text-zinc-700 font-semibold mt-1">Preload a high-quality fresher profile template to start fast.</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => onLoadPreset('tech')}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-zinc-300 hover:border-indigo-500 hover:bg-slate-50 transition text-center group shadow-xs"
            id="preset_tech_btn"
          >
            <span className="text-xs font-bold text-zinc-800 group-hover:text-indigo-600 transition">Dev / Tech</span>
            <span className="text-[10px] text-[#111802] font-bold mt-0.5">Software Engg</span>
          </button>
          <button
            onClick={() => onLoadPreset('business')}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-zinc-300 hover:border-indigo-500 hover:bg-slate-50 transition text-center group shadow-xs"
            id="preset_business_btn"
          >
            <span className="text-xs font-bold text-zinc-800 group-hover:text-indigo-600 transition">Business</span>
            <span className="text-[10px] text-[#111114] font-bold mt-0.5">Marketing & BA</span>
          </button>
          <button
            onClick={() => onLoadPreset('design')}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-zinc-300 hover:border-indigo-500 hover:bg-slate-50 transition text-center group shadow-xs"
            id="preset_design_btn"
          >
            <span className="text-xs font-bold text-zinc-800 group-hover:text-indigo-600 transition">Designer</span>
            <span className="text-[10px] text-[#010108] font-bold mt-0.5">UI/UX & Product</span>
          </button>
        </div>
      </div>

      {/* Accordion List */}
      <div className="flex flex-col gap-3">
        {/* Personal Details */}
        <div className="border border-zinc-200/80 rounded-xl overflow-hidden shadow-inner-sm">
          <button
            onClick={() => toggleSection('personal')}
            className={`w-full flex items-center justify-between p-4 text-left font-medium transition-colors ${
              activeSection === 'personal' ? 'bg-indigo-50/50 text-indigo-900 border-b border-zinc-150' : 'bg-zinc-50/70 text-zinc-700 hover:bg-zinc-50'
            }`}
            id="accordion_personal_btn"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <User className="w-4 h-4 text-indigo-500" />
              1. Personal & Contact Info
            </span>
            {activeSection === 'personal' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {activeSection === 'personal' && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 bg-white">
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Full Name</label>
                <input
                  type="text"
                  value={data.personalInfo.fullName}
                  onChange={(e) => handlePersonalInfoChange('fullName', e.target.value)}
                  placeholder="e.g. Alex Rivera"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-zinc-900 font-semibold placeholder-zinc-500 transition shadow-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Target Job Title</label>
                <input
                  type="text"
                  value={data.personalInfo.jobTitle}
                  onChange={(e) => handlePersonalInfoChange('jobTitle', e.target.value)}
                  placeholder="e.g. Software Engineering Fresher"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 transition shadow-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Email Address</label>
                <input
                  type="email"
                  value={data.personalInfo.email}
                  onChange={(e) => handlePersonalInfoChange('email', e.target.value)}
                  placeholder="name@example.com"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 transition shadow-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={data.personalInfo.phone}
                  onChange={(e) => handlePersonalInfoChange('phone', e.target.value)}
                  placeholder="+1 (555) 123-4567"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 transition shadow-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Location</label>
                <input
                  type="text"
                  value={data.personalInfo.location}
                  onChange={(e) => handlePersonalInfoChange('location', e.target.value)}
                  placeholder="City, State"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 transition shadow-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">LinkedIn URL</label>
                <input
                  type="text"
                  value={data.personalInfo.linkedin}
                  onChange={(e) => handlePersonalInfoChange('linkedin', e.target.value)}
                  placeholder="linkedin.com/in/username"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 transition shadow-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">GitHub Portfolio</label>
                <input
                  type="text"
                  value={data.personalInfo.github}
                  onChange={(e) => handlePersonalInfoChange('github', e.target.value)}
                  placeholder="github.com/username"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 transition shadow-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Personal Portfolio / Website</label>
                <input
                  type="text"
                  value={data.personalInfo.portfolio}
                  onChange={(e) => handlePersonalInfoChange('portfolio', e.target.value)}
                  placeholder="myportfolio.info"
                  className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 transition shadow-xs"
                />
              </div>
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-zinc-800">Professional Summary</label>
                  <button
                    onClick={() => onImproveText('personalInfo', 'summary', data.personalInfo.summary)}
                    disabled={!data.personalInfo.summary || improvingField === 'personalInfo.summary'}
                    className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-850 disabled:text-zinc-400 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    {improvingField === 'personalInfo.summary' ? 'Refining...' : 'AI Standardize'}
                  </button>
                </div>
                <textarea
                  value={data.personalInfo.summary}
                  onChange={(e) => handlePersonalInfoChange('summary', e.target.value)}
                  rows={3}
                  placeholder="A quick 2-3 sentence overview highlighting your focus fields, major projects, and drive."
                  className="w-full text-sm p-3 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 transition shadow-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Education (Crucial for freshers!) */}
        <div className="border border-zinc-200/80 rounded-xl overflow-hidden shadow-inner-sm">
          <button
            onClick={() => toggleSection('education')}
            className={`w-full flex items-center justify-between p-4 text-left font-medium transition-colors ${
              activeSection === 'education' ? 'bg-indigo-50/50 text-indigo-900 border-b border-zinc-150' : 'bg-zinc-50/70 text-zinc-700 hover:bg-zinc-50'
            }`}
            id="accordion_education_btn"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <GraduationCap className="w-4 h-4 text-indigo-500" />
              2. Education & Academy
            </span>
            {activeSection === 'education' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {activeSection === 'education' && (
            <div className="p-4 flex flex-col gap-4 bg-white">
              {data.education.map((edu, index) => (
                <div key={edu.id} className="p-4 border border-zinc-200 rounded-xl bg-zinc-50/50 relative shadow-xs">
                  <button
                    onClick={() => removeListItem('education', index)}
                    className="absolute top-4 right-4 p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg text-zinc-550 transition"
                    title="Remove college entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pr-8">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-zinc-800 mb-1">College / University Name</label>
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={(e) => updateListField<EducationType>('education', index, 'institution', e.target.value)}
                        placeholder="e.g. State Tech University"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Degree Type</label>
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) => updateListField<EducationType>('education', index, 'degree', e.target.value)}
                        placeholder="e.g. Bachelor of Science"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Field of Study</label>
                      <input
                        type="text"
                        value={edu.fieldOfStudy}
                        onChange={(e) => updateListField<EducationType>('education', index, 'fieldOfStudy', e.target.value)}
                        placeholder="e.g. Computer Science & Engineering"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Cumulative GPA (or Grades)</label>
                      <input
                        type="text"
                        value={edu.gpa}
                        onChange={(e) => updateListField<EducationType>('education', index, 'gpa', e.target.value)}
                        placeholder="e.g. 3.8 / 4.0 or 85%"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">University Location</label>
                      <input
                        type="text"
                        value={edu.location}
                        onChange={(e) => updateListField<EducationType>('education', index, 'location', e.target.value)}
                        placeholder="Austin, TX"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Start Year</label>
                      <input
                        type="text"
                        value={edu.startYear}
                        onChange={(e) => updateListField<EducationType>('education', index, 'startYear', e.target.value)}
                        placeholder="2022"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Graduation Year (Expected)</label>
                      <input
                        type="text"
                        value={edu.endYear}
                        onChange={(e) => updateListField<EducationType>('education', index, 'endYear', e.target.value)}
                        placeholder="2026"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                onClick={addEducation}
                className="flex items-center justify-center gap-2 py-2 w-full text-sm font-semibold border border-dashed border-indigo-200 text-indigo-600 rounded-xl hover:bg-indigo-50/50 transition"
                id="add_education_btn"
              >
                <Plus className="w-4 h-4" />
                Add College/School
              </button>
            </div>
          )}
        </div>

        {/* Key Projects (Fleshers live on Projects!) */}
        <div className="border border-zinc-200/80 rounded-xl overflow-hidden shadow-inner-sm">
          <button
            onClick={() => toggleSection('projects')}
            className={`w-full flex items-center justify-between p-4 text-left font-medium transition-colors ${
              activeSection === 'projects' ? 'bg-indigo-50/50 text-indigo-900 border-b border-zinc-150' : 'bg-zinc-50/70 text-zinc-700 hover:bg-zinc-50'
            }`}
            id="accordion_projects_btn"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <FolderGit2 className="w-4 h-4 text-indigo-500" />
              3. Highlight Projects
            </span>
            {activeSection === 'projects' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {activeSection === 'projects' && (
            <div className="p-4 flex flex-col gap-4 bg-white">
              {data.projects.map((proj, index) => (
                <div key={proj.id} className="p-4 border border-zinc-200 rounded-xl bg-zinc-50/50 relative shadow-xs">
                  <button
                    onClick={() => removeListItem('projects', index)}
                    className="absolute top-4 right-4 p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg text-zinc-550 transition"
                    title="Remove project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="flex flex-col gap-3 pr-8">
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Project Name</label>
                      <input
                        type="text"
                        value={proj.title}
                        onChange={(e) => updateListField<ProjectType>('projects', index, 'title', e.target.value)}
                        placeholder="e.g. SmartSpend: AI Financial Visualizer"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-zinc-800 mb-1">Technologies Used</label>
                        <input
                          type="text"
                          value={proj.technologies}
                          onChange={(e) => updateListField<ProjectType>('projects', index, 'technologies', e.target.value)}
                          placeholder="React, Python, Redis, SQL"
                          className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-800 mb-1">Project Demo/Code Link (Optional)</label>
                        <input
                          type="text"
                          value={proj.link || ''}
                          onChange={(e) => updateListField<ProjectType>('projects', index, 'link', e.target.value)}
                          placeholder="e.g. github.com/user/project"
                          className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-zinc-800">Key Execution Details (STAR Method! What, How, & Impact)</label>
                        <button
                          onClick={() => onImproveText('projects', `projects.${index}.description`, proj.description)}
                          disabled={!proj.description || improvingField === `projects.${index}.description`}
                          className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-850 disabled:text-zinc-400 transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          {improvingField === `projects.${index}.description` ? 'Synthesizing...' : 'AI Elevate bullet'}
                        </button>
                      </div>
                      <textarea
                        value={proj.description}
                        onChange={(e) => updateListField<ProjectType>('projects', index, 'description', e.target.value)}
                        rows={3}
                        placeholder="Built a web scraper that fetches pricing. Rendered beautiful analytics charts. Achieved 20% speedup."
                        className="w-full text-sm p-3 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                onClick={addProject}
                className="flex items-center justify-center gap-2 py-2 w-full text-sm font-semibold border border-dashed border-indigo-200 text-indigo-600 rounded-xl hover:bg-indigo-50/50 transition"
                id="add_project_btn"
              >
                <Plus className="w-4 h-4" />
                Add New Project
              </button>
            </div>
          )}
        </div>

        {/* Experience & Practical Roles */}
        <div className="border border-zinc-200/80 rounded-xl overflow-hidden shadow-inner-sm">
          <button
            onClick={() => toggleSection('experience')}
            className={`w-full flex items-center justify-between p-4 text-left font-medium transition-colors ${
              activeSection === 'experience' ? 'bg-indigo-50/50 text-indigo-900 border-b border-zinc-150' : 'bg-zinc-50/70 text-zinc-700 hover:bg-zinc-50'
            }`}
            id="accordion_experience_btn"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <Briefcase className="w-4 h-4 text-indigo-500" />
              4. Internships & Experience
            </span>
            {activeSection === 'experience' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {activeSection === 'experience' && (
            <div className="p-4 flex flex-col gap-4 bg-white">
              <p className="text-[11px] text-zinc-700 font-semibold bg-indigo-50/40 p-2.5 rounded-lg border border-indigo-100 shadow-2xs">Include internships, freelance, club leadership, volunteer work, or final-year projects.</p>
              {data.experience.map((exp, index) => (
                <div key={exp.id} className="p-4 border border-zinc-200 rounded-xl bg-zinc-50/50 relative shadow-xs">
                  <button
                    onClick={() => removeListItem('experience', index)}
                    className="absolute top-4 right-4 p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg text-zinc-550 transition"
                    title="Remove experience"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pr-8">
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Company / Organization</label>
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) => updateListField<ExperienceType>('experience', index, 'company', e.target.value)}
                        placeholder="e.g. Innovate Labs"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Job Role / Position</label>
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) => updateListField<ExperienceType>('experience', index, 'role', e.target.value)}
                        placeholder="e.g. Software Engineer Intern / Lead Designer"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Office Location</label>
                      <input
                        type="text"
                        value={exp.location}
                        onChange={(e) => updateListField<ExperienceType>('experience', index, 'location', e.target.value)}
                        placeholder="Remote / Seattle, WA"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold text-zinc-800 mb-1">Start Date</label>
                        <input
                          type="text"
                          value={exp.startDate}
                          onChange={(e) => updateListField<ExperienceType>('experience', index, 'startDate', e.target.value)}
                          placeholder="June 2025"
                          className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-800 mb-1">End Date</label>
                        <input
                          type="text"
                          value={exp.endDate}
                          onChange={(e) => updateListField<ExperienceType>('experience', index, 'endDate', e.target.value)}
                          placeholder="Sept 2025 or Present"
                          className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                        />
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-zinc-800">Roles / Accomplishments</label>
                        <button
                          onClick={() => onImproveText('experience', `experience.${index}.description`, exp.description)}
                          disabled={!exp.description || improvingField === `experience.${index}.description`}
                          className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-855 disabled:text-zinc-400 transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          {improvingField === `experience.${index}.description` ? 'Synthesizing...' : 'AI Elevate bullet'}
                        </button>
                      </div>
                      <textarea
                        value={exp.description}
                        onChange={(e) => updateListField<ExperienceType>('experience', index, 'description', e.target.value)}
                        rows={3}
                        placeholder="Summarize the core roles, tasks, and quantifiable metrics of your project/internship"
                        className="w-full text-sm p-3 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                onClick={addExperience}
                className="flex items-center justify-center gap-2 py-2 w-full text-sm font-semibold border border-dashed border-indigo-200 text-indigo-600 rounded-xl hover:bg-indigo-50/50 transition"
                id="add_experience_btn"
              >
                <Plus className="w-4 h-4" />
                Add Internship/Experience
              </button>
            </div>
          )}
        </div>

        {/* Skill Clusters */}
        <div className="border border-zinc-200/80 rounded-xl overflow-hidden shadow-inner-sm">
          <button
            onClick={() => toggleSection('skills')}
            className={`w-full flex items-center justify-between p-4 text-left font-medium transition-colors ${
              activeSection === 'skills' ? 'bg-indigo-50/50 text-indigo-900 border-b border-zinc-150' : 'bg-zinc-50/70 text-zinc-700 hover:bg-zinc-50'
            }`}
            id="accordion_skills_btn"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <Settings className="w-4 h-4 text-indigo-500" />
              5. Skills & Focus Domains
            </span>
            {activeSection === 'skills' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {activeSection === 'skills' && (
            <div className="p-4 flex flex-col gap-4 bg-white">
              {/* Intelligent Suggestions Grid */}
              <div>
                <p className="text-xs text-zinc-700 mb-2 font-bold">Quick Suggestion Chips (Click to insert into your primary skills category):</p>
                <div className="flex flex-wrap gap-1.5 p-2 bg-zinc-100/60 border border-zinc-200 rounded-xl max-h-32 overflow-y-auto shadow-inner-xs">
                  {Object.entries(POPULAR_SKILLS).map(([track, list]) => 
                    list.map(skill => (
                      <button
                        key={`${track}_${skill}`}
                        onClick={() => handleAddSuggestedSkill(skill)}
                        className="text-[10px] px-2 py-1 bg-white hover:bg-indigo-50 text-zinc-800 hover:text-indigo-700 border border-zinc-350 hover:border-indigo-300 rounded-full transition font-semibold cursor-pointer shadow-2xs"
                      >
                        + {skill}
                      </button>
                    ))
                  )}
                </div>
              </div>

              {data.skills.map((category, index) => (
                <div key={category.id} className="p-4 border border-zinc-200 rounded-xl bg-zinc-50/50 relative shadow-xs">
                  <button
                    onClick={() => removeListItem('skills', index)}
                    className="absolute top-4 right-4 p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg text-zinc-550 transition"
                    title="Remove category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="flex flex-col gap-3 pr-8">
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Category Header Name</label>
                      <input
                        type="text"
                        value={category.categoryName}
                        onChange={(e) => updateListField<SkillCategory>('skills', index, 'categoryName', e.target.value)}
                        placeholder="e.g. Programming Languages / Core Tech"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Skills (comma-separated list)</label>
                      <input
                        type="text"
                        value={category.skills}
                        onChange={(e) => updateListField<SkillCategory>('skills', index, 'skills', e.target.value)}
                        placeholder="Python, Java, Git, Photoshop"
                        className="w-full text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                onClick={addSkillCategory}
                className="flex items-center justify-center gap-2 py-2 w-full text-sm font-semibold border border-dashed border-indigo-200 text-indigo-600 rounded-xl hover:bg-indigo-50/50 transition"
                id="add_skill_btn"
              >
                <Plus className="w-4 h-4" />
                Add Skill Domain
              </button>
            </div>
          )}
        </div>

        {/* Certifications (Very good for freshers!) */}
        <div className="border border-zinc-200/80 rounded-xl overflow-hidden shadow-inner-sm">
          <button
            onClick={() => toggleSection('certifications')}
            className={`w-full flex items-center justify-between p-4 text-left font-medium transition-colors ${
              activeSection === 'certifications' ? 'bg-indigo-50/50 text-indigo-900 border-b border-zinc-150' : 'bg-zinc-50/70 text-zinc-700 hover:bg-zinc-50'
            }`}
            id="accordion_certifications_btn"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <FileBadge2 className="w-4 h-4 text-indigo-500" />
              6. Certifications
            </span>
            {activeSection === 'certifications' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {activeSection === 'certifications' && (
            <div className="p-4 flex flex-col gap-3 bg-white">
              {data.certifications.map((cert, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={cert}
                    onChange={(e) => updateStringItem('certifications', index, e.target.value)}
                    placeholder="e.g. AWS Certified Cloud Practitioner (2025)"
                    className="flex-1 text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                  />
                  <button
                    onClick={() => removeStringItem('certifications', index)}
                    className="p-2 text-zinc-500 hover:bg-red-50 hover:text-red-500 rounded-lg transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <button
                onClick={() => addStringItem('certifications')}
                className="flex items-center justify-center gap-2 py-2 w-full text-sm font-semibold border border-dashed border-indigo-200 text-indigo-600 rounded-xl hover:bg-indigo-50/50 transition"
              >
                <Plus className="w-4 h-4" />
                Add Certification
              </button>
            </div>
          )}
        </div>

        {/* Extracurriculars & Achievements */}
        <div className="border border-zinc-200/80 rounded-xl overflow-hidden shadow-inner-sm">
          <button
            onClick={() => toggleSection('achievements')}
            className={`w-full flex items-center justify-between p-4 text-left font-medium transition-colors ${
              activeSection === 'achievements' ? 'bg-indigo-50/50 text-indigo-900 border-b border-zinc-150' : 'bg-zinc-50/70 text-zinc-700 hover:bg-zinc-50'
            }`}
            id="accordion_achievements_btn"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <Award className="w-4 h-4 text-indigo-500" />
              7. Achievements & Activities
            </span>
            {activeSection === 'achievements' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {activeSection === 'achievements' && (
            <div className="p-4 flex flex-col gap-3 bg-white">
              {data.achievements.map((ach, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={ach}
                    onChange={(e) => updateStringItem('achievements', index, e.target.value)}
                    placeholder="e.g. 1st Place Winner - State Varsity Hackathon 2025"
                    className="flex-1 text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 font-semibold placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-xs"
                  />
                  <button
                    onClick={() => removeStringItem('achievements', index)}
                    className="p-2 text-zinc-500 hover:bg-red-50 hover:text-red-500 rounded-lg transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <button
                onClick={() => addStringItem('achievements')}
                className="flex items-center justify-center gap-2 py-2 w-full text-sm font-semibold border border-dashed border-indigo-200 text-indigo-600 rounded-xl hover:bg-indigo-50/50 transition"
              >
                <Plus className="w-4 h-4" />
                Add Achievement
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
