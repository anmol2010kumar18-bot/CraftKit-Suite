/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  FileText, 
  Layers, 
  HelpCircle, 
  Sparkles, 
  ChevronRight, 
  Flame, 
  Info,
  BookOpen,
  ArrowRight,
  MonitorCheck,
  Cpu,
  BadgeAlert,
  Shield,
  Zap,
  Globe,
  Lock,
  CheckCircle,
  FileDown,
  Wand2,
  ListFilter,
  Check,
  Sparkle,
  ArrowUpRight,
  Printer,
  Edit2
} from 'lucide-react';
import { ResumeData, ResumeDesignConfig } from './types';
import { techFresherTemplate, businessFresherTemplate, designFresherTemplate } from './data/mockResumes';
import ResumeForm from './components/ResumeForm';
import ResumePreview from './components/ResumePreview';
import PdfCruncher from './components/PdfCruncher';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'resume' | 'cruncher'>('home');
  const [resumeData, setResumeData] = useState<ResumeData>(techFresherTemplate);
  const [improvingField, setImprovingField] = useState<string | null>(null);

  // Resume Designer Configuration Defaults
  const [designConfig, setDesignConfig] = useState<ResumeDesignConfig>({
    templateId: 'modern',
    themeColor: '#4f46e5', // Corporate indigo
    fontFamily: 'font-sans',
    fontSize: 'sm',
    lineDensity: 'normal'
  });

  const handleResumeChange = (updated: ResumeData) => {
    setResumeData(updated);
  };

  const handleConfigChange = (updatedConfig: ResumeDesignConfig) => {
    setDesignConfig(updatedConfig);
  };

  // Change preset data based on tracks
  const handleLoadPreset = (role: 'tech' | 'business' | 'design') => {
    if (role === 'tech') setResumeData(techFresherTemplate);
    if (role === 'business') setResumeData(businessFresherTemplate);
    if (role === 'design') setResumeData(designFresherTemplate);
  };

  // Safe Server-Side Gemini API Proxy Caller
  const handleImproveText = async (section: string, fieldPath: string, textToElevate: string) => {
    setImprovingField(fieldPath);
    try {
      const isSummary = fieldPath === 'personalInfo.summary';
      const endpoint = isSummary ? '/api/generate-summary' : '/api/improve-bullet';
      const body = isSummary 
        ? { title: resumeData.personalInfo.jobTitle, text: textToElevate }
        : { text: textToElevate };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      if (!response.ok) {
        throw new Error('Endpoint processing fail');
      }

      const payload = await response.json();
      if (payload.improvedText) {
        if (isSummary) {
          setResumeData(prev => ({
            ...prev,
            personalInfo: {
              ...prev.personalInfo,
              summary: payload.improvedText
            }
          }));
        } else {
          // Dynamic list indexing parser (e.g. projects.0.description)
          const tokens = fieldPath.split('.');
          const listName = tokens[0] as 'projects' | 'experience';
          const index = parseInt(tokens[1], 10);
          const propName = tokens[2] as 'description';

          const listSource = resumeData[listName];
          if (listSource && Array.isArray(listSource)) {
            const targetList = [...listSource];
            if (targetList[index]) {
              targetList[index] = {
                ...targetList[index],
                [propName]: payload.improvedText
              };

              setResumeData(prev => ({
                ...prev,
                [listName]: targetList
              }));
            }
          } else {
            console.error(`AI refinement target list ${listName} is not a valid list in resumeData`);
          }
        }
      }
    } catch (err) {
      console.error('AI refinement operational mismatch:', err);
    } finally {
      setImprovingField(null);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-indigo-500 selection:text-white" id="main_viewport_root">
      
      {/* 1. BRAND HEADER RIBBON */}
      <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur sticky top-0 z-50 px-4 py-3 shadow-md" id="master_header">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Logo Brand Title */}
          <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => setActiveTab('home')}>
            <div className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-500 rounded-xl shadow-lg shadow-indigo-500/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-zinc-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-black tracking-tight text-white uppercase">CRAFTKIT</span>
                <span className="text-[9px] font-bold text-amber-400 bg-amber-950 border border-amber-900/50 px-1.5 py-0.5 rounded-full uppercase tracking-wider">CREATIVE OS v2.0</span>
              </div>
              <p className="text-[10px] text-zinc-400 font-medium">Artisan Developer Resume Studio & Interactive PDF Workspace</p>
            </div>
          </div>

          {/* Desktop Workspace Switches */}
          <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800" id="tabs_workspace_selector">
            <button
              onClick={() => setActiveTab('home')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold tracking-tight transition-all cursor-pointer ${
                activeTab === 'home' 
                  ? 'bg-zinc-800 text-white shadow-xs' 
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              id="tab_selector_home"
            >
              <Sparkle className="w-3.5 h-3.5 text-amber-500" />
              Discover
            </button>
            <button
              onClick={() => setActiveTab('resume')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold tracking-tight transition-all cursor-pointer ${
                activeTab === 'resume' 
                  ? 'bg-indigo-600 text-white shadow-xs' 
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              id="tab_selector_resume"
            >
              <FileText className="w-3.5 h-3.5" />
              Resume Builder
            </button>
            <button
              onClick={() => setActiveTab('cruncher')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold tracking-tight transition-all cursor-pointer ${
                activeTab === 'cruncher' 
                  ? 'bg-indigo-600 text-white shadow-xs' 
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              id="tab_selector_cruncher"
            >
              <Layers className="w-3.5 h-3.5" />
              PDF Cruncher & Editor
            </button>
          </div>
        </div>
      </header>

      {/* 2. MAIN LANDING INFOBAR */}
      <section className="bg-zinc-900 border-b border-zinc-800 py-3.5 px-4" id="introductory_fresher_insights">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="p-1 bg-zinc-800 text-amber-400 rounded-md">
              <Flame className="w-4 h-4 animate-pulse" />
            </span>
            <p className="font-medium text-zinc-300">
              <strong className="text-white">Workspace Alert:</strong> 100% Client-Side WebAssembly algorithms active. Your documents never touch external storage logs!
            </p>
          </div>
          <div className="flex items-center gap-2 text-zinc-400 self-start md:self-auto font-medium">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
            <span>Processors powered by safe server-side Gemini 3.5 AI Fallbacks</span>
          </div>
        </div>
      </section>

      {/* 3. WORKSPACE CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 py-6" id="workspace_viewport">
        {activeTab === 'home' ? (
          /* WORKSPACE ZERO: BEAUTIFUL LANDING OS PAGE FOR CRAFTKIT */
          <div className="flex flex-col gap-12 py-4" id="craftkit_landing_page">
            
            {/* HERO SEGMENT */}
            <div className="relative rounded-3xl overflow-hidden border border-zinc-800/80 bg-zinc-900/40 p-8 md:p-14 text-center flex flex-col items-center gap-6 max-w-5xl mx-auto w-full shadow-2xl">
              {/* Radial gradient glow in background */}
              <div className="absolute inset-0 bg-radial-gradient from-indigo-900/20 via-transparent to-transparent pointer-events-none" />
              
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-xs text-amber-400 font-bold select-none shadow-xs animate-pulse">
                <Sparkles className="w-3.5 h-3.5" />
                CraftKit Premium Version 2.0 Live
              </div>

              <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white max-w-3xl leading-tight">
                Document Craftsmanship <br className="hidden md:block"/> 
                <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-amber-500 bg-clip-text text-transparent">
                  Redefined for Professionals
                </span>
              </h1>

              <p className="text-zinc-400 text-sm md:text-base font-medium max-w-2xl leading-relaxed">
                Design ATS-ready, high-converting digital resumes and execute heavy PDF engineering tasks 100% locally. Edit layouts, replace text phrases inside PDF files visually with Gemini, split pages, compress bytes, and apply custom watermark branding.
              </p>

              {/* ACTION CTAs BUTTONS */}
              <div className="flex flex-col sm:flex-row gap-3 mt-4 w-full justify-center max-w-xl">
                <button
                  onClick={() => setActiveTab('resume')}
                  className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-750 text-white rounded-xl text-xs font-black tracking-tight transition shadow-lg hover:shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  Launch Resume Artisan Studio
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setActiveTab('cruncher')}
                  className="px-6 py-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-150 border border-zinc-750 hover:border-zinc-700 rounded-xl text-xs font-black tracking-tight transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  Explore PDF Cruncher Suite
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
                </button>
              </div>

              {/* Mini Features List */}
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-6 border-t border-zinc-800/80 pt-6 text-xs text-zinc-400 font-medium">
                <div className="flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                  <span>100% Client-Side WebAssembly</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Interactive Visual PDF Editor</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-amber-500" />
                  <span>Gemini standardizer assistant</span>
                </div>
              </div>
            </div>

            {/* TRUST METRICS STRIP */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto w-full text-center">
              <div className="p-4 bg-zinc-900/60 border border-zinc-800/50 rounded-2xl flex flex-col gap-1">
                <span className="text-xl md:text-2xl font-black text-indigo-400">0 KB</span>
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Cloud Storage Risk</span>
              </div>
              <div className="p-4 bg-zinc-900/60 border border-zinc-800/50 rounded-2xl flex flex-col gap-1">
                <span className="text-xl md:text-2xl font-black text-amber-500">6 SECONDS</span>
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Recruiter Review Speed</span>
              </div>
              <div className="p-4 bg-zinc-900/60 border border-zinc-800/50 rounded-2xl flex flex-col gap-1">
                <span className="text-xl md:text-2xl font-black text-violet-400">100%</span>
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Client Isolation</span>
              </div>
              <div className="p-4 bg-zinc-900/60 border border-zinc-800/50 rounded-2xl flex flex-col gap-1">
                <span className="text-xl md:text-2xl font-black text-emerald-400">FREE</span>
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Academic Open Access</span>
              </div>
            </div>

            {/* CORE CAPABILITIES BENTO-GRID */}
            <div className="flex flex-col gap-4 max-w-5xl mx-auto w-full">
              <div className="text-center mb-4">
                <span className="text-indigo-400 font-extrabold uppercase tracking-wider text-[10px]">Pillars of Precision</span>
                <h3 className="text-xl md:text-2xl font-black text-white mt-1">Supercharged Document Utilities</h3>
                <p className="text-zinc-400 text-xs max-w-md mx-auto mt-1">Eliminate dependencies on heavy subscriptions. Experience fast visual edits, deep layouts, and total asset sovereignty.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Bento Card 1: Resume Studio */}
                <div className="bg-zinc-900/50 hover:bg-zinc-900/80 border border-zinc-850 hover:border-indigo-500/20 rounded-2xl p-6 transition duration-300 flex flex-col justify-between gap-4 group">
                  <div className="flex flex-col gap-2">
                    <div className="p-2.5 bg-indigo-950/50 text-indigo-400 border border-indigo-900/30 rounded-xl w-fit">
                      <FileText className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-white group-hover:text-indigo-300 transition">Resume Builder Studio</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                      Establish professional, standardized layouts target-matched for modern corporate filters. Customize typography clusters and colors.
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveTab('resume')}
                    className="text-xs font-bold text-indigo-400 flex items-center gap-1.5 hover:text-indigo-300 cursor-pointer w-fit"
                  >
                    Build Resume 
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Bento Card 2: Interactive PDF Engine */}
                <div className="bg-zinc-900/50 hover:bg-zinc-900/80 border border-zinc-850 hover:border-amber-500/20 rounded-2xl p-6 transition duration-300 flex flex-col justify-between gap-4 group">
                  <div className="flex flex-col gap-2">
                    <div className="p-2.5 bg-amber-950/50 text-amber-500 border border-amber-900/30 rounded-xl w-fit">
                      <Edit2 className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition">Visual PDF Text Editor</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                      Modify, append, remove, or replace text layouts inside PDF templates visually using AI structure. No complicated Docx pipelines required.
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveTab('cruncher')}
                    className="text-xs font-bold text-amber-500 flex items-center gap-1.5 hover:text-amber-400 cursor-pointer w-fit"
                  >
                    Open Editor
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Bento Card 3: Heavy Duty Cruncher Suite */}
                <div className="bg-zinc-900/50 hover:bg-zinc-900/80 border border-zinc-850 hover:border-purple-500/20 rounded-2xl p-6 transition duration-300 flex flex-col justify-between gap-4 group">
                  <div className="flex flex-col gap-2">
                    <div className="p-2.5 bg-purple-950/50 text-purple-400 border border-purple-900/30 rounded-xl w-fit">
                      <Layers className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-white group-hover:text-purple-300 transition">Artisan PDF Utility Deck</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                      Merge disjointed segments, slice page intervals, compress bloated file bytes instantly, and stamp custom visual watermark branding securely.
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveTab('cruncher')}
                    className="text-xs font-bold text-purple-400 flex items-center gap-1.5 hover:text-purple-300 cursor-pointer w-fit"
                  >
                    Launch Utilities
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* SECURITY & SANDBOX TRUST CARD */}
            <div className="max-w-5xl mx-auto w-full rounded-2xl border border-zinc-800 bg-zinc-900/20 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-zinc-900 border border-zinc-750 text-emerald-400 rounded-xl flex items-center justify-center">
                  <Lock className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-white">100% Secure Cryptographic Isolation</h4>
                  <p className="text-xs text-zinc-400 mt-1 max-w-xl leading-relaxed font-semibold">
                    We take documentation security with absolute seriousness. CraftKit executes heavy WebAssembly operations directly within your web browser sandbox (local storage & cache logic). No raw data leaks, zero background tracking, and zero remote logs are compiled.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-[10px] text-zinc-400 font-bold self-start md:self-center">
                <span className="px-2.5 py-1 rounded bg-zinc-800 border border-zinc-700 uppercase">WASM Core</span>
                <span className="px-2.5 py-1 rounded bg-zinc-800 border border-zinc-700 uppercase">Acrobat-Free</span>
                <span className="px-2.5 py-1 rounded bg-zinc-800 border border-zinc-700 uppercase">No Tracking</span>
              </div>
            </div>

            {/* ARTISAN PLANS & PLAYGROUND DETAILS */}
            <div className="flex flex-col gap-4 max-w-5xl mx-auto w-full mt-1">
              <div className="text-center mb-2">
                <span className="text-amber-400 font-extrabold uppercase tracking-wider text-[10px]">Academic & Developer License</span>
                <h3 className="text-xl font-black text-white mt-1">Zero-Bound Access Matrix</h3>
                <p className="text-zinc-400 text-xs">A transparent overview of feature sets made free for candidates global-wide.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto w-full">
                {/* Tier 1: Pioneer free */}
                <div className="p-6 bg-zinc-900/40 rounded-2xl border border-zinc-850 flex flex-col justify-between gap-6 relative">
                  <div className="flex flex-col gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Community Pillar</span>
                      <h4 className="text-lg font-black text-white mt-1">Standard Free tier</h4>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-white">$0</span>
                      <span className="text-xs text-zinc-500 font-semibold">/ forever</span>
                    </div>
                    <ul className="text-xs text-zinc-400 flex flex-col gap-2 font-semibold pt-3 border-t border-zinc-800">
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-indigo-400" /> Standard ATS resume builder presets
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-indigo-400" /> Merge multiple PDF files instantly
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-indigo-400" /> Client-side split and layout slice
                      </li>
                    </ul>
                  </div>
                  <button 
                    onClick={() => setActiveTab('resume')}
                    className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    Get Started Instantly
                  </button>
                </div>

                {/* Tier 2: Craftsman Pro */}
                <div className="p-6 bg-gradient-to-br from-indigo-950/10 to-zinc-900/60 rounded-2xl border-2 border-indigo-500/30 flex flex-col justify-between gap-6 relative shadow-lg">
                  <div className="absolute top-3 right-3 px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-[9px] font-bold uppercase tracking-wider animate-pulse">
                    Selected choice
                  </div>
                  <div className="flex flex-col gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest block">Professional Power</span>
                      <h4 className="text-lg font-black text-white mt-1">CraftKit Artisan Pro</h4>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-indigo-400">$0</span>
                      <span className="text-xs text-zinc-500 font-semibold">/ candidate open-sourced</span>
                    </div>
                    <ul className="text-xs text-zinc-350 flex flex-col gap-2 font-semibold pt-3 border-t border-zinc-800">
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-500" /> 
                        <span>Unlimited <strong>✨ AI bullet standardized overrides</strong></span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-500" /> 
                        <span>Full access <strong>Visual PDF Layout Editor</strong></span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-500" /> Native translation nodes & branding stamps
                      </li>
                    </ul>
                  </div>
                  <button 
                    onClick={() => setActiveTab('cruncher')}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-750 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer"
                  >
                    Launch Artisan Workspace
                  </button>
                </div>
              </div>
            </div>

          </div>
        ) : activeTab === 'resume' ? (
          /* WORKSPACE A: RESUME BUILDING GRAPH */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start animate-fade-in" id="resume_building_graph">
            
            {/* Form Column */}
            <div className="flex flex-col gap-4">
              <div className="p-5 bg-gradient-to-br from-indigo-950/20 to-zinc-900 border border-indigo-900/40 rounded-3xl">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-400 animate-spin" />
                  Elevating Entry-Level Profiles
                </h3>
                <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                  Struggling to describe assignments professionally? Add raw phrases in the summary or details textareas and tap the <span className="font-bold text-indigo-400">✨ AI Standardize</span> button to let Gemini synthesize high-impact STAR descriptors instantly.
                </p>
              </div>

              <ResumeForm 
                data={resumeData}
                onChange={handleResumeChange}
                onLoadPreset={handleLoadPreset}
                onImproveText={handleImproveText}
                improvingField={improvingField}
              />
            </div>

            {/* Visualizer Column */}
            <div className="sticky top-20">
              <ResumePreview 
                data={resumeData}
                config={designConfig}
                onConfigChange={handleConfigChange}
              />
            </div>
          </div>
        ) : (
          /* WORKSPACE B: PDF CRUNCHER MODULES */
          <div className="flex flex-col gap-5" id="pdf_crunching_suite">
            {/* Mini introduction banner */}
            <div className="p-6 bg-gradient-to-r from-zinc-900 to-indigo-950/25 border border-zinc-800 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
                  <span className="p-1 bg-indigo-500/10 text-indigo-400 rounded-lg">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  Integrated Document Hub & PDF Cruncher
                </h2>
                <p className="text-xs text-zinc-400 mt-1">Merge lists, slice pages, compress binaries, view and visually edit PDF content inside the visual render portal.</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium">
                <MonitorCheck className="w-4 h-4 text-emerald-500" />
                <span>WebAssembly processing block active</span>
              </div>
            </div>

            {/* Main Workbench component */}
            <PdfCruncher />
          </div>
        )}
      </main>

      {/* 4. FOOTER CREDITS */}
      <footer className="border-t border-zinc-800 bg-zinc-900/30 py-8 px-4 mt-12 text-zinc-500 font-medium" id="master_footer">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-xs text-center sm:text-left">
          <div className="flex flex-col gap-1.5 max-w-md">
            <span className="text-sm font-black text-white px-2 py-0.5 bg-zinc-800 border border-zinc-700/80 rounded-md w-fit mx-auto sm:mx-0">CRAFTKIT</span>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Design templates and perform complex PDF merges, slices, file watermarking, and AI-driven textual overrides locally. Built for privacy-centric candidates and editors.
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-2 text-zinc-400">
            <p>&copy; 2026 CraftKit Suite. All Rights Reserved.</p>
            <p className="text-[10px] text-zinc-500">
              Under Apache-2.0 License. Formats and document nodes are calculated inside the secure browser context sandbox.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
