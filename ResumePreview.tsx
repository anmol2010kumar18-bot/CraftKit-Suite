/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { 
  Download, 
  Settings2, 
  Palette, 
  FileText, 
  Smartphone, 
  Monitor, 
  Printer, 
  Maximize2,
  Minimize2,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Github,
  Globe,
  Eye
} from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { ResumeData, ResumeDesignConfig, DesignTemplateId } from '../types';

interface ResumePreviewProps {
  data: ResumeData;
  config: ResumeDesignConfig;
  onConfigChange: (config: ResumeDesignConfig) => void;
}

const CONSTANT_THEME_COLORS = [
  { name: 'Obsidian Jet', value: '#18181b' },
  { name: 'Royal Indigo', value: '#4f46e5' },
  { name: 'Emerald Velvet', value: '#059669' },
  { name: 'Crimson Rust', value: '#b91c1c' },
  { name: 'Corporate Steel', value: '#0284c7' },
  { name: 'Warm Amber', value: '#d97706' }
];

const memoColors = new Map<string, string>();

const convertOklchToRgb = (colorStr: string): string => {
  if (!colorStr) return colorStr;
  const trimmed = colorStr.trim();
  if (!trimmed.includes('oklch')) return trimmed;
  if (memoColors.has(trimmed)) return memoColors.get(trimmed)!;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = trimmed;
      ctx.fillRect(0, 0, 1, 1);
      const data = ctx.getImageData(0, 0, 1, 1).data;
      const res = `rgba(${data[0]}, ${data[1]}, ${data[2]}, ${data[3] / 255})`;
      memoColors.set(trimmed, res);
      return res;
    }
  } catch (e) {
    console.error('oklch conversion error:', e);
  }
  return 'rgba(128, 128, 128, 1)';
};

export default function ResumePreview({ data, config, onConfigChange }: ResumePreviewProps) {
  const resumePrintRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [scaleFactor, setScaleFactor] = useState<number>(0.8); // Scale to fit screen elegantly

  // Update specific style configuration
  const handleStyleChange = (key: keyof ResumeDesignConfig, value: string) => {
    onConfigChange({
      ...config,
      [key]: value
    });
  };

  // Export to PDF function with html2canvas and jsPDF
  const handleExportPDF = async (previewOnly = false) => {
    if (!resumePrintRef.current) return;
    setExporting(true);

    try {
      // Force temporary styling for canvas capture (exact pixel size matching standard A4)
      const element = resumePrintRef.current;
      
      // Keep original states to restore later
      const originalWidth = element.style.width;
      const originalTransform = element.style.transform;
      const originalTransformOrigin = element.style.transformOrigin;
      const originalMargin = element.style.margin;

      // Set to precise A4 desktop dimensions during compile
      element.style.width = '794px'; 
      element.style.transform = 'none';
      element.style.transformOrigin = 'unset';
      element.style.margin = '0';

      const canvas = await html2canvas(element, {
        scale: 2, // High resolution
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          // 1. Process and inline/sanitize all stylesheets in the cloned document
          try {
            const sheets = Array.from(clonedDoc.styleSheets);
            for (const sheet of sheets) {
              try {
                const rules = sheet.cssRules || sheet.rules;
                if (!rules) continue;
                
                let cssText = '';
                for (const rule of Array.from(rules)) {
                  cssText += rule.cssText + '\n';
                }
                
                if (cssText.includes('oklch')) {
                  // Convert all oklch values
                  const oklchRegex = /oklch\([^)]+\)/g;
                  cssText = cssText.replace(oklchRegex, (match) => {
                    try {
                      return convertOklchToRgb(match);
                    } catch (e) {
                      return match;
                    }
                  });
                  
                  // Create a replacement style tag with sanitized css
                  const styleTag = clonedDoc.createElement('style');
                  styleTag.textContent = cssText;
                  clonedDoc.head.appendChild(styleTag);
                  
                  // Remove original link or style element to prevent HTML2Canvas from reloading it
                  if (sheet.ownerNode && sheet.ownerNode.parentNode) {
                    sheet.ownerNode.parentNode.removeChild(sheet.ownerNode);
                  }
                }
              } catch (sheetErr) {
                console.warn('Skipped CSSRule parsing for stylesheet:', sheetErr);
              }
            }
          } catch (e) {
            console.error('Error rewriting cloned stylesheets:', e);
          }

          // 2. Intercept and rewrite any inline colors with oklch
          try {
            const allElements = clonedDoc.getElementsByTagName('*');
            for (const el of Array.from(allElements)) {
              const htmlEl = el as HTMLElement;
              if (htmlEl.style) {
                for (let i = 0; i < htmlEl.style.length; i++) {
                  const prop = htmlEl.style[i];
                  const val = htmlEl.style.getPropertyValue(prop);
                  if (val && val.includes('oklch')) {
                    const cleanVal = val.replace(/oklch\([^)]+\)/g, (match) => convertOklchToRgb(match));
                    htmlEl.style.setProperty(prop, cleanVal);
                  }
                }
              }
            }
          } catch (e) {
            console.error('Error correcting inline elements styles:', e);
          }

          // 3. Shim getComputedStyle inside the cloned window context
          if (clonedDoc.defaultView) {
            try {
              const originalGetComputedStyle = clonedDoc.defaultView.getComputedStyle;
              clonedDoc.defaultView.getComputedStyle = function (elt, pseudoElt) {
                const res = originalGetComputedStyle.call(this, elt, pseudoElt);
                return new Proxy(res, {
                  get(target, prop, receiver) {
                    const val = Reflect.get(target, prop, receiver);
                    if (typeof val === 'function') {
                      if (prop === 'getPropertyValue') {
                        return function (propertyName: string) {
                          const origValue = target.getPropertyValue(propertyName);
                          if (typeof origValue === 'string' && origValue.includes('oklch')) {
                            return origValue.replace(/oklch\([^)]+\)/g, (m) => convertOklchToRgb(m));
                          }
                          return origValue;
                        };
                      }
                      return val.bind(target);
                    }
                    if (typeof val === 'string' && val.includes('oklch')) {
                      return val.replace(/oklch\([^)]+\)/g, (m) => convertOklchToRgb(m));
                    }
                    return val;
                  }
                });
              };
            } catch (e) {
              console.error('Error applying getComputedStyle overrides:', e);
            }
          }
        }
      });

      // Restore original container style sheets
      element.style.width = originalWidth;
      element.style.transform = originalTransform;
      element.style.transformOrigin = originalTransformOrigin;
      element.style.margin = originalMargin;

      const imgWidth = 210; // A4 standard width in mm
      const pageHeight = 297; // A4 standard height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      const pdf = new jsPDF('p', 'mm', 'a4');
      let position = 0;

      const imgData = canvas.toDataURL('image/png', 1.0);

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      // Add extra pages if needed
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      if (previewOnly) {
        const previewUrl = pdf.output('bloburl');
        window.open(previewUrl, '_blank');
      } else {
        const formattedName = data.personalInfo.fullName ? data.personalInfo.fullName.replace(/\s+/g, '_') : 'fresher';
        pdf.save(`${formattedName}_Resume.pdf`);
      }
    } catch (err) {
      console.error('PDF generation error: ', err);
    } finally {
      setExporting(false);
    }
  };

  // Spacing class resolvers
  const getDensityClass = () => {
    switch (config.lineDensity) {
      case 'tight': return 'gap-1.5 md:gap-2';
      case 'relaxed': return 'gap-4 md:gap-5';
      default: return 'gap-2.5 md:gap-3';
    }
  };

  const getSubDensityClass = () => {
    switch (config.lineDensity) {
      case 'tight': return 'space-y-0.5';
      case 'relaxed': return 'space-y-2';
      default: return 'space-y-1';
    }
  };

  const getFontSizeClass = () => {
    switch (config.fontSize) {
      case 'xs': return 'text-[11px] md:text-xs leading-relaxed';
      case 'base': return 'text-[13px] md:text-sm leading-relaxed';
      default: return 'text-[12px] md:text-[13px] leading-relaxed';
    }
  };

  const getFontFamilyClass = () => {
    switch (config.fontFamily) {
      case 'font-serif': return 'font-serif';
      case 'font-mono': return 'font-mono';
      default: return 'font-sans';
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full bg-zinc-50 border border-zinc-200/80 rounded-2xl p-4 lg:sticky lg:top-4" id="resume_preview_workspace">
      {/* Top Controller Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-zinc-500" />
          <span className="text-xs font-bold text-zinc-700">Visual Controls</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Print/Download Standard */}
          <button
            onClick={() => handleExportPDF(true)}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm hover:shadow transition-all disabled:bg-indigo-400 cursor-pointer"
            id="view_resume_pdf_btn"
          >
            <Eye className="w-3.5 h-3.5" />
            {exporting ? 'Rendering...' : 'View PDF'}
          </button>

          <button
            onClick={() => handleExportPDF(false)}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-semibold shadow-sm hover:shadow transition-all disabled:bg-zinc-400 cursor-pointer"
            id="export_resume_pdf_btn"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Generating...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* Style Editors Accordion Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-white rounded-xl border border-zinc-200/65 shadow-inner-sm">
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Layout Template</label>
          <select
            value={config.templateId}
            onChange={(e) => handleStyleChange('templateId', e.target.value as DesignTemplateId)}
            className="w-full text-xs bg-zinc-50 border border-zinc-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer text-[#010112] font-semibold"
          >
            <option value="modern" className="text-zinc-900">Modern Classic</option>
            <option value="tech_mono" className="text-zinc-900">Tech Grid Mono</option>
            <option value="executive" className="text-zinc-900">Academic Serif</option>
            <option value="bento" className="text-zinc-900">Sleek Bento</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Font Family</label>
          <select
            value={config.fontFamily}
            onChange={(e) => handleStyleChange('fontFamily', e.target.value as any)}
            className="w-full text-xs bg-zinc-50 border border-zinc-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer text-[#020217] font-semibold"
          >
            <option value="font-sans" className="text-zinc-900">Standard Inter</option>
            <option value="font-serif" className="text-zinc-900">Elegant Serif</option>
            <option value="font-mono" className="text-zinc-900">JetBrains Mono</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Text Scaling</label>
          <select
            value={config.fontSize}
            onChange={(e) => handleStyleChange('fontSize', e.target.value as any)}
            className="w-full text-xs bg-zinc-50 border border-zinc-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer text-[#02021b] font-semibold"
          >
            <option value="xs" className="text-zinc-900">Dense (Smaller)</option>
            <option value="sm" className="text-zinc-900">Balanced (Default)</option>
            <option value="base" className="text-zinc-900">Spacious (Large)</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Spacing Density</label>
          <select
            value={config.lineDensity}
            onChange={(e) => handleStyleChange('lineDensity', e.target.value as any)}
            className="w-full text-xs bg-zinc-50 border border-zinc-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer text-[#01010e] font-semibold"
          >
            <option value="tight" className="text-zinc-900">Compressed</option>
            <option value="normal" className="text-zinc-900">Standard</option>
            <option value="relaxed" className="text-zinc-900">Comfortable</option>
          </select>
        </div>
      </div>

      {/* Theme Accent Color Picker Buttons */}
      <div className="flex flex-col gap-2 bg-white rounded-xl border border-zinc-200/65 p-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Accent Theme Color</span>
          <span className="text-[10px] text-zinc-400 font-mono">{config.themeColor}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {CONSTANT_THEME_COLORS.map((col) => (
            <button
              key={col.value}
              onClick={() => handleStyleChange('themeColor', col.value)}
              className="w-5 h-5 rounded-md border border-zinc-200 cursor-pointer hover:scale-110 active:scale-95 transition-transform shadow-xs flex items-center justify-center"
              style={{ backgroundColor: col.value }}
              title={col.name}
            >
              {config.themeColor === col.value && (
                <span className="w-1.5 h-1.5 bg-white rounded-full block shadow-md" />
              )}
            </button>
          ))}
          <input 
            type="color" 
            value={config.themeColor} 
            onChange={(e) => handleStyleChange('themeColor', e.target.value)}
            className="w-5 h-5 p-0 bg-transparent rounded-md cursor-pointer border border-zinc-200" 
            title="Custom Picker"
          />
        </div>
      </div>

      {/* Screen Scaler Slider (Makes it easy to view A4 fully or zoom in) */}
      <div className="flex items-center justify-between bg-zinc-100 rounded-lg py-1.5 px-3 text-[11px] text-zinc-600">
        <span className="font-semibold">Scale Preview View:</span>
        <div className="flex items-center gap-2">
          <button onClick={() => setScaleFactor(Math.max(0.5, scaleFactor - 0.1))} className="p-1 hover:bg-zinc-200 text-zinc-700 font-bold rounded">-</button>
          <span className="font-mono">{Math.round(scaleFactor * 100)}%</span>
          <button onClick={() => setScaleFactor(Math.min(1.2, scaleFactor + 0.1))} className="p-1 hover:bg-zinc-200 text-zinc-700 font-bold rounded">+</button>
        </div>
      </div>

      {/* Print Document Paper Container - Scalable wrapper */}
      <div className="w-full flex justify-center items-start overflow-auto py-2 bg-zinc-200/60 rounded-xl border border-zinc-300">
        <div 
          style={{ 
            width: `${794 * scaleFactor}px`,
            position: 'relative',
          }}
          className="flex-shrink-0"
        >
          <div
            style={{ 
              transform: `scale(${scaleFactor})`, 
              transformOrigin: 'top left',
              transition: 'transform 0.05s ease',
              width: '794px',
            }}
          >
            {/* EXACT A4 PAPER DIMENSION CONTAINER */}
            <div
              ref={resumePrintRef}
              id="a4_printed_resume"
              className={`w-[794px] min-h-[1123px] bg-white p-[45px] text-zinc-900 shadow-2xl relative select-text text-left flex flex-col gap-6 ${getFontFamilyClass()} ${getFontSizeClass()}`}
            >
            {/* 1. LAYOUT: MODERN CLASSIC */}
            {config.templateId === 'modern' && (
              <>
                {/* Header block */}
                <div className="flex flex-col gap-1.5 pb-5 border-b-2" style={{ borderColor: config.themeColor }}>
                  <h1 className="text-3xl font-extrabold tracking-tight uppercase" style={{ color: config.themeColor }}>
                    {data.personalInfo.fullName || 'YOUR NAME'}
                  </h1>
                  <h2 className="text-base font-bold text-zinc-600 uppercase tracking-wide">
                    {data.personalInfo.jobTitle || 'TARGET ROLE'}
                  </h2>
                  
                  {/* Contact Grid */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-500 mt-2 font-medium">
                    {data.personalInfo.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {data.personalInfo.email}
                      </span>
                    )}
                    {data.personalInfo.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {data.personalInfo.phone}
                      </span>
                    )}
                    {data.personalInfo.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {data.personalInfo.location}
                      </span>
                    )}
                    {data.personalInfo.linkedin && (
                      <span className="flex items-center gap-1 text-zinc-600 hover:underline">
                        <Linkedin className="w-3 h-3" /> {data.personalInfo.linkedin}
                      </span>
                    )}
                    {data.personalInfo.github && (
                      <span className="flex items-center gap-1 text-zinc-600 hover:underline">
                        <Github className="w-3 h-3" /> {data.personalInfo.github}
                      </span>
                    )}
                    {data.personalInfo.portfolio && (
                      <span className="flex items-center gap-1 text-zinc-600 hover:underline">
                        <Globe className="w-3 h-3" /> {data.personalInfo.portfolio}
                      </span>
                    )}
                  </div>
                </div>

                {/* Main dynamic subsections */}
                <div className={`flex flex-col ${getDensityClass()}`}>
                  {/* Summary */}
                  {data.personalInfo.summary && (
                    <div className="flex flex-col gap-1">
                      <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: config.themeColor }}>Professional Summary</h3>
                      <p className="text-zinc-600 font-normal leading-relaxed">{data.personalInfo.summary}</p>
                    </div>
                  )}

                  {/* Education */}
                  {data.education.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: config.themeColor }}>Education</h3>
                      <div className={`flex flex-col ${getSubDensityClass()}`}>
                        {data.education.map((edu) => (
                          <div key={edu.id} className="flex justify-between items-start">
                            <div>
                              <p className="font-bold text-zinc-800">{edu.institution || 'Institution Name'}</p>
                              <p className="text-zinc-500 italic font-medium">
                                {edu.degree}{edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}
                                {edu.gpa ? ` • GPA: ${edu.gpa}` : ''}
                              </p>
                            </div>
                            <div className="text-right text-zinc-500 font-semibold text-xs">
                              <p>{edu.location}</p>
                              <p>{edu.startYear} – {edu.endYear || 'Present'}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Projects */}
                  {data.projects.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: config.themeColor }}>Key Projects</h3>
                      <div className={`flex flex-col ${getSubDensityClass()}`}>
                        {data.projects.map((proj) => (
                          <div key={proj.id} className="flex flex-col">
                            <div className="flex justify-between items-center">
                              <p className="font-bold text-zinc-800">
                                {proj.title || 'Project Title'}
                                {proj.link && <span className="text-xs text-zinc-400 font-normal ml-2">({proj.link})</span>}
                              </p>
                              <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 font-mono">{proj.technologies ? `[ ${proj.technologies} ]` : ''}</span>
                            </div>
                            <p className="text-zinc-600 mt-1 whitespace-pre-line leading-relaxed">{proj.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Internships/Experience */}
                  {data.experience.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: config.themeColor }}>Experience & Internships</h3>
                      <div className={`flex flex-col ${getSubDensityClass()}`}>
                        {data.experience.map((exp) => (
                          <div key={exp.id} className="flex flex-col">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-bold text-zinc-800">
                                  {exp.role || 'Junior Role'}
                                </p>
                                <p className="text-zinc-500 italic font-medium">{exp.company || 'Company Name'} • {exp.location}</p>
                              </div>
                              <p className="text-zinc-500 text-xs font-semibold">{exp.startDate} – {exp.endDate}</p>
                            </div>
                            <p className="text-zinc-600 mt-1 whitespace-pre-line leading-relaxed">{exp.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Skills */}
                  {data.skills.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: config.themeColor }}>Core Expertise</h3>
                      <div className={`flex flex-col ${getSubDensityClass()}`}>
                        {data.skills.map((cluster) => (
                          <p key={cluster.id} className="text-zinc-600">
                            <strong className="text-zinc-800">{cluster.categoryName || 'Skills'}: </strong>
                            {cluster.skills}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Certifications & Achievements Grouped */}
                  <div className="grid grid-cols-2 gap-4">
                    {data.certifications.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: config.themeColor }}>Certifications</h3>
                        <ul className="list-disc list-inside text-zinc-600">
                          {data.certifications.filter(Boolean).map((cert, i) => (
                            <li key={i}>{cert}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {data.achievements.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: config.themeColor }}>Achievements</h3>
                        <ul className="list-disc list-inside text-zinc-600">
                          {data.achievements.filter(Boolean).map((ach, i) => (
                            <li key={i}>{ach}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* 2. LAYOUT: TECH GRID MONO */}
            {config.templateId === 'tech_mono' && (
              <div className="flex flex-col gap-5 border border-zinc-800 p-6 rounded-lg font-mono">
                {/* Header block */}
                <div className="flex flex-col gap-1 pb-4 border-b border-dashed border-zinc-300">
                  <span className="text-xs uppercase font-extrabold tracking-widest bg-zinc-900 text-zinc-100 px-2 py-0.5 w-max">FRESHER PROFILE</span>
                  <h1 className="text-3xl font-bold tracking-tight uppercase mt-2">
                    {data.personalInfo.fullName || 'USERNAME_RAW'}
                  </h1>
                  <h2 className="text-sm font-medium tracking-wide">
                    &gt; {data.personalInfo.jobTitle || 'DEVELOPER'}
                  </h2>
                  
                  {/* Contact */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 mt-3 font-semibold">
                    {data.personalInfo.email && <span>[E]: {data.personalInfo.email}</span>}
                    {data.personalInfo.phone && <span>[P]: {data.personalInfo.phone}</span>}
                    {data.personalInfo.location && <span>[L]: {data.personalInfo.location}</span>}
                    {data.personalInfo.linkedin && <span>[LINKEDIN]: {data.personalInfo.linkedin}</span>}
                    {data.personalInfo.github && <span>[GITHUB]: {data.personalInfo.github}</span>}
                  </div>
                </div>

                {/* Horizontal dynamic grids */}
                <div className={`flex flex-col ${getDensityClass()}`}>
                  {/* Summary */}
                  {data.personalInfo.summary && (
                    <div className="flex flex-col gap-1">
                      <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">// ABOUT MISSION</p>
                      <p className="text-zinc-600 leading-relaxed font-sans">{data.personalInfo.summary}</p>
                    </div>
                  )}

                  {/* Education */}
                  {data.education.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">// ACADEMIC RECOGNIZANCE</p>
                      <div className="flex flex-col gap-2">
                        {data.education.map((edu) => (
                          <div key={edu.id} className="p-3 bg-zinc-50 rounded border border-zinc-200">
                            <p className="font-extrabold text-zinc-850 text-zinc-800">&gt;&gt; {edu.institution}</p>
                            <p className="text-zinc-500 font-medium">
                              {edu.degree} - {edu.fieldOfStudy} ({edu.startYear} - {edu.endYear})
                            </p>
                            {edu.gpa && <p className="text-[11px] font-bold text-zinc-400 mt-1">GRADE REPORT: {edu.gpa}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Skills Grid - highlight mono */}
                  {data.skills.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">// CAPABILITY STACK</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {data.skills.map((cluster) => (
                          <div key={cluster.id} className="p-2 border border-zinc-200/90 rounded bg-white">
                            <strong className="text-zinc-800 text-[11px] uppercase">&gt; {cluster.categoryName}</strong>
                            <p className="text-zinc-500 text-xs mt-0.5">{cluster.skills}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Projects */}
                  {data.projects.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">// SANDBOX BUILDS</p>
                      <div className="flex flex-col gap-3">
                        {data.projects.map((proj) => (
                          <div key={proj.id} className="flex flex-col">
                            <p className="font-bold text-zinc-800">
                              + {proj.title}
                              {proj.link && <span className="text-zinc-400 font-normal ml-2">[{proj.link}]</span>}
                            </p>
                            <span className="text-[9px] uppercase tracking-wider text-indigo-600 font-bold">STK: {proj.technologies}</span>
                            <p className="text-zinc-600 font-sans mt-1">{proj.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Certs & Achievements */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    {data.certifications.length > 0 && (
                      <div className="flex flex-col gap-1">
                        <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">// VERIFIED CREDENTIALS</p>
                        <div className="text-xs text-zinc-600 flex flex-col gap-1 font-sans">
                          {data.certifications.filter(Boolean).map((cert, idx) => (
                            <p key={idx}>- {cert}</p>
                          ))}
                        </div>
                      </div>
                    )}

                    {data.achievements.length > 0 && (
                      <div className="flex flex-col gap-1">
                        <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">// PINNACLES & ACTIVITIES</p>
                        <div className="text-xs text-zinc-600 flex flex-col gap-1 font-sans">
                          {data.achievements.filter(Boolean).map((ach, idx) => (
                            <p key={idx}>- {ach}</p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 3. LAYOUT: ACADEMIC SERIF */}
            {config.templateId === 'executive' && (
              <div className="flex flex-col gap-5 text-zinc-950 font-serif px-8">
                {/* Header Center aligned */}
                <div className="text-center flex flex-col gap-1.5 pb-4 border-b border-zinc-950">
                  <h1 className="text-4xl font-normal uppercase tracking-[2px] text-zinc-900">
                    {data.personalInfo.fullName || 'Academic Name'}
                  </h1>
                  <h2 className="text-xs tracking-[1.5px] uppercase italic text-zinc-600">
                    {data.personalInfo.jobTitle || 'Artisan Specialization'}
                  </h2>
                  <div className="flex justify-center flex-wrap gap-2 text-[11px] text-zinc-500 mt-3 font-sans font-medium">
                    {data.personalInfo.email && <span>{data.personalInfo.email}</span>}
                    {data.personalInfo.phone && <span>• {data.personalInfo.phone}</span>}
                    {data.personalInfo.location && <span>• {data.personalInfo.location}</span>}
                    {data.personalInfo.portfolio && <span>• {data.personalInfo.portfolio}</span>}
                  </div>
                </div>

                <div className={`flex flex-col ${getDensityClass()}`}>
                  {/* Summary */}
                  {data.personalInfo.summary && (
                    <div className="flex flex-col gap-1">
                      <h3 className="text-xs font-bold tracking-widest uppercase border-b border-zinc-200 pb-1 text-zinc-700">// Synopsis</h3>
                      <p className="text-zinc-600 italic font-serif leading-relaxed pr-2">{data.personalInfo.summary}</p>
                    </div>
                  )}

                  {/* Education */}
                  {data.education.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="text-xs font-bold tracking-widest uppercase border-b border-zinc-200 pb-1 text-zinc-700">// Scholastic Background</h3>
                      <div className="flex flex-col gap-2.5">
                        {data.education.map((edu) => (
                          <div key={edu.id} className="flex justify-between items-start">
                            <div className="font-serif">
                              <p className="font-bold text-zinc-900 text-sm">{edu.institution}</p>
                              <p className="text-zinc-600 italic text-[12px]">{edu.degree} in {edu.fieldOfStudy}</p>
                              {edu.gpa && <p className="text-[11px] text-zinc-500 font-sans mt-0.5">Performance index: {edu.gpa}</p>}
                            </div>
                            <div className="text-right text-[11px] text-zinc-500 font-sans">
                              <p>{edu.location}</p>
                              <p>{edu.startYear} – {edu.endYear}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Work Experience */}
                  {data.experience.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="text-xs font-bold tracking-widest uppercase border-b border-zinc-200 pb-1 text-zinc-700">// Practical Endeavors</h3>
                      <div className="flex flex-col gap-3">
                        {data.experience.map((exp) => (
                          <div key={exp.id} className="flex flex-col">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-bold text-zinc-900 text-sm">{exp.role}</p>
                                <p className="text-[12px] text-zinc-600 italic">{exp.company} — {exp.location}</p>
                              </div>
                              <p className="text-[11px] font-sans text-zinc-500">{exp.startDate} – {exp.endDate}</p>
                            </div>
                            <p className="text-zinc-600 text-xs mt-1.5 leading-relaxed">{exp.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Projects */}
                  {data.projects.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="text-xs font-bold tracking-widest uppercase border-b border-zinc-200 pb-1 text-zinc-700">// Technical Exhibitions</h3>
                      <div className="flex flex-col gap-3">
                        {data.projects.map((proj) => (
                          <div key={proj.id} className="flex flex-col">
                            <p className="font-bold text-zinc-900 text-sm">{proj.title}</p>
                            <span className="text-[10px] text-zinc-500 italic font-mono mb-1">{proj.technologies}</span>
                            <p className="text-zinc-600 text-xs leading-relaxed">{proj.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* End columns */}
                  <div className="grid grid-cols-2 gap-4">
                    {data.skills.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <h3 className="text-xs font-bold tracking-widest uppercase border-b border-zinc-200 pb-1 text-zinc-700">// Technical Competencies</h3>
                        {data.skills.map((cluster) => (
                          <p key={cluster.id} className="text-xs text-zinc-600">
                            <strong>{cluster.categoryName}:</strong> {cluster.skills}
                          </p>
                        ))}
                      </div>
                    )}

                    {data.achievements.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <h3 className="text-xs font-bold tracking-widest uppercase border-b border-zinc-200 pb-1 text-zinc-700">// Distinctions</h3>
                        <ul className="list-disc list-inside text-xs text-zinc-600 leading-relaxed">
                          {data.achievements.filter(Boolean).map((ach, index) => (
                            <li key={index}>{ach}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 4. LAYOUT: SLEEK BENTO */}
            {config.templateId === 'bento' && (
              <div className="flex flex-col gap-4 font-sans bg-zinc-50/40 p-4 rounded-xl border border-zinc-200/50">
                {/* Visual Header Block as large card */}
                <div className="p-6 bg-zinc-900 text-white rounded-xl shadow-md flex justify-between items-start">
                  <div>
                    <h1 className="text-3xl font-extrabold tracking-tight">{data.personalInfo.fullName || 'Bento Explorer'}</h1>
                    <p className="text-indigo-400 font-semibold tracking-wide uppercase text-xs mt-1">{data.personalInfo.jobTitle || 'Active Fresher'}</p>
                    <p className="text-zinc-400 mt-2 text-xs font-normal leading-relaxed max-w-lg">{data.personalInfo.summary}</p>
                  </div>

                  <div className="bg-zinc-800 p-4 rounded-lg flex flex-col gap-1.5 text-[11px] text-zinc-300 font-mono self-stretch justify-center border border-zinc-700/80">
                    {data.personalInfo.email && <span className="truncate">mail: {data.personalInfo.email}</span>}
                    {data.personalInfo.phone && <span>tel: {data.personalInfo.phone}</span>}
                    {data.personalInfo.location && <span>loc: {data.personalInfo.location}</span>}
                  </div>
                </div>

                {/* Grid layout */}
                <div className="grid grid-cols-12 gap-3.5">
                  {/* Left Column blocks */}
                  <div className="col-span-8 flex flex-col gap-3.5">
                    {/* Projects */}
                    {data.projects.length > 0 && (
                      <div className="p-4 bg-white border border-zinc-200 rounded-xl shadow-xs">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-100 pb-1.5 mb-2.5">Key Projects Portfolio</h3>
                        <div className="flex flex-col gap-3">
                          {data.projects.map((proj) => (
                            <div key={proj.id} className="p-3 bg-zinc-50 rounded-lg hover:shadow-xs transition">
                              <p className="font-bold text-zinc-900 text-sm">
                                {proj.title}
                                {proj.link && <span className="text-[11px] font-normal text-indigo-500 hover:underline ml-2">{proj.link}</span>}
                              </p>
                              <p className="text-[10px] text-zinc-500 font-semibold font-mono mt-0.5">{proj.technologies}</p>
                              <p className="text-zinc-600 text-xs mt-1.5">{proj.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Work experiences */}
                    {data.experience.length > 0 && (
                      <div className="p-4 bg-white border border-zinc-200 rounded-xl shadow-xs">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-100 pb-1.5 mb-2.5">Intern/Leadership Timeline</h3>
                        <div className="flex flex-col gap-2.5">
                          {data.experience.map((exp) => (
                            <div key={exp.id} className="flex justify-between items-start p-2 bg-slate-50/50 rounded-md">
                              <div>
                                <p className="font-bold text-zinc-900 text-xs">{exp.role} @ {exp.company}</p>
                                <p className="text-[11px] text-zinc-600 mt-0.5">{exp.description}</p>
                              </div>
                              <span className="text-[9px] font-mono whitespace-nowrap font-bold text-zinc-400 bg-white border border-zinc-200 px-1.5 py-0.5 rounded">{exp.startDate} - {exp.endDate}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column blocks */}
                  <div className="col-span-4 flex flex-col gap-3.5">
                    {/* Education Card */}
                    {data.education.length > 0 && (
                      <div className="p-4 bg-white border border-zinc-200 rounded-xl shadow-xs">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-100 pb-1.5 mb-2.5">Scholastic Roots</h3>
                        {data.education.map((edu) => (
                          <div key={edu.id} className="text-xs mb-2">
                            <p className="font-bold text-zinc-900">{edu.institution}</p>
                            <p className="text-zinc-500">{edu.degree}</p>
                            {edu.gpa && <p className="font-mono text-[9px] text-zinc-400 mt-1 bg-zinc-50 py-0.5 px-1.5 w-max rounded">GPA: {edu.gpa}</p>}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Skills Card */}
                    {data.skills.length > 0 && (
                      <div className="p-4 bg-white border border-zinc-200 rounded-xl shadow-xs">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-100 pb-1.5 mb-2.5 font-sans">Core Stack</h3>
                        <div className="flex flex-col gap-2 text-xs">
                          {data.skills.map((cluster) => (
                            <div key={cluster.id} className="p-1.5 bg-zinc-50/80 rounded-md">
                              <p className="font-semibold text-zinc-700 text-[10px] uppercase font-mono">{cluster.categoryName}</p>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {cluster.skills.split(',').map((u, i) => (
                                  <span key={i} className="text-[9px] px-1.5 py-0.5 bg-white border border-zinc-200 text-zinc-600 rounded font-medium">
                                    {u.trim()}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Achievements Card */}
                    {data.achievements.length > 0 && (
                      <div className="p-4 bg-white border border-zinc-200 rounded-xl shadow-xs flex-1">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-100 pb-1.5 mb-2.5">Distinctions</h3>
                        <ul className="text-[11px] text-zinc-500 list-disc list-inside flex flex-col gap-1 rounded-lg">
                          {data.achievements.filter(Boolean).map((ach, idx) => (
                            <li key={idx} className="leading-snug">{ach}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
