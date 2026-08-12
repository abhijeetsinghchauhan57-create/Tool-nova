import React, { useState, useRef } from 'react';
import { 
  Plus, Trash2, Download, Printer, Save, FileText, Layout, Type, Palette, 
  ChevronUp, ChevronDown, Check, Eye, Edit3, ArrowLeft, AlertCircle, Sparkles, MoveUp, MoveDown
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from '../Toast';
import { saveDocument, recordToolUsage } from '../../lib/supabase';

export interface ResumeData {
  personalInfo: {
    fullName: string;
    jobTitle: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    github: string;
    portfolio: string;
  };
  summary: string;
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    fieldOfStudy: string;
    startDate: string;
    endDate: string;
    grade: string;
    description: string;
  }>;
  experience: Array<{
    id: string;
    jobTitle: string;
    company: string;
    location: string;
    startDate: string;
    endDate: string;
    currentJob: boolean;
    description: string;
  }>;
  projects: Array<{
    id: string;
    name: string;
    description: string;
    technologies: string;
    link: string;
    github: string;
  }>;
  skills: string[];
  certifications: Array<{
    id: string;
    name: string;
    issuer: string;
    date: string;
    credentialId: string;
  }>;
  achievements: string[];
  languages: string[];
  interests: string[];
  references: Array<{
    id: string;
    name: string;
    relation: string;
    company: string;
    contact: string;
  }>;
}

export const ResumeBuilderTool: React.FC = () => {
  // Empty default resume data — NO FAKE PERSONAL INFORMATION
  const [resume, setResume] = useState<ResumeData>({
    personalInfo: {
      fullName: '',
      jobTitle: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      portfolio: '',
    },
    summary: '',
    education: [],
    experience: [],
    projects: [],
    skills: [],
    certifications: [],
    achievements: [],
    languages: [],
    interests: [],
    references: [],
  });

  // Settings
  const [template, setTemplate] = useState<
    'modern' | 'classic' | 'minimal' | 'executive' | 'professional' | 'creative' | 'ats' | 'international'
  >('modern');
  const [accentColor, setAccentColor] = useState<string>('#4f46e5');
  const [fontFamily, setFontFamily] = useState<'sans' | 'serif' | 'mono'>('sans');
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [newSkill, setNewSkill] = useState('');
  const [newLanguage, setNewLanguage] = useState('');
  const [newInterest, setNewInterest] = useState('');
  const [newAchievement, setNewAchievement] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();

  // Helper update personal info
  const updatePersonalInfo = (field: keyof ResumeData['personalInfo'], value: string) => {
    setResume((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value },
    }));
  };

  // Education Handlers
  const addEducation = () => {
    setResume((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        {
          id: Math.random().toString(36).substring(2, 9),
          institution: '',
          degree: '',
          fieldOfStudy: '',
          startDate: '',
          endDate: '',
          grade: '',
          description: '',
        },
      ],
    }));
  };

  const updateEducation = (id: string, field: string, value: string) => {
    setResume((prev) => ({
      ...prev,
      education: prev.education.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  };

  const removeEducation = (id: string) => {
    setResume((prev) => ({
      ...prev,
      education: prev.education.filter((item) => item.id !== id),
    }));
  };

  // Experience Handlers
  const addExperience = () => {
    setResume((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        {
          id: Math.random().toString(36).substring(2, 9),
          jobTitle: '',
          company: '',
          location: '',
          startDate: '',
          endDate: '',
          currentJob: false,
          description: '',
        },
      ],
    }));
  };

  const updateExperience = (id: string, field: string, value: any) => {
    setResume((prev) => ({
      ...prev,
      experience: prev.experience.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  };

  const removeExperience = (id: string) => {
    setResume((prev) => ({
      ...prev,
      experience: prev.experience.filter((item) => item.id !== id),
    }));
  };

  // Project Handlers
  const addProject = () => {
    setResume((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          id: Math.random().toString(36).substring(2, 9),
          name: '',
          description: '',
          technologies: '',
          link: '',
          github: '',
        },
      ],
    }));
  };

  const updateProject = (id: string, field: string, value: string) => {
    setResume((prev) => ({
      ...prev,
      projects: prev.projects.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  };

  const removeProject = (id: string) => {
    setResume((prev) => ({
      ...prev,
      projects: prev.projects.filter((item) => item.id !== id),
    }));
  };

  // Skills
  const addSkill = () => {
    if (!newSkill.trim()) return;
    setResume((prev) => ({ ...prev, skills: [...prev.skills, newSkill.trim()] }));
    setNewSkill('');
  };

  const removeSkill = (index: number) => {
    setResume((prev) => ({ ...prev, skills: prev.skills.filter((_, i) => i !== index) }));
  };

  // Certifications
  const addCertification = () => {
    setResume((prev) => ({
      ...prev,
      certifications: [
        ...prev.certifications,
        {
          id: Math.random().toString(36).substring(2, 9),
          name: '',
          issuer: '',
          date: '',
          credentialId: '',
        },
      ],
    }));
  };

  const updateCertification = (id: string, field: string, value: string) => {
    setResume((prev) => ({
      ...prev,
      certifications: prev.certifications.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  };

  const removeCertification = (id: string) => {
    setResume((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((item) => item.id !== id),
    }));
  };

  // Languages & Interests
  const addLanguage = () => {
    if (!newLanguage.trim()) return;
    setResume((prev) => ({ ...prev, languages: [...prev.languages, newLanguage.trim()] }));
    setNewLanguage('');
  };

  const addInterest = () => {
    if (!newInterest.trim()) return;
    setResume((prev) => ({ ...prev, interests: [...prev.interests, newInterest.trim()] }));
    setNewInterest('');
  };

  const addAchievement = () => {
    if (!newAchievement.trim()) return;
    setResume((prev) => ({ ...prev, achievements: [...prev.achievements, newAchievement.trim()] }));
    setNewAchievement('');
  };

  // Check if resume is completely blank
  const isResumeEmpty = () => {
    const p = resume.personalInfo;
    const hasName = p.fullName.trim().length > 0;
    const hasContact = p.email.trim().length > 0 || p.phone.trim().length > 0;
    const hasSection =
      resume.summary.trim().length > 0 ||
      resume.education.length > 0 ||
      resume.experience.length > 0 ||
      resume.skills.length > 0;
    return !hasName && !hasContact && !hasSection;
  };

  // Export PDF
  const handleExportPdf = async () => {
    if (isResumeEmpty()) {
      showToast('Add some information before exporting your resume.', 'error');
      return;
    }

    if (!previewRef.current) return;
    setIsExporting(true);

    try {
      const element = previewRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      const fileName = `${(resume.personalInfo.fullName || 'Resume').replace(/\s+/g, '_')}.pdf`;
      pdf.save(fileName);

      await recordToolUsage('resume-builder', 'Resume Builder', fileName);
      showToast('Resume PDF exported successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to generate PDF resume. Please try print export.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    if (isResumeEmpty()) {
      showToast('Add some information before printing your resume.', 'error');
      return;
    }
    window.print();
  };

  const handleSaveDraft = async () => {
    const docName = resume.personalInfo.fullName ? `${resume.personalInfo.fullName} Resume` : 'Untitled Resume';
    await saveDocument(docName, 'resume-builder', resume);
    showToast('Saved resume draft successfully!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* MOBILE SWITCHER & TOP CONTROL BAR */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-2 lg:hidden w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('editor')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'editor' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border text-slate-700'
            }`}
          >
            Edit Resume
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'preview' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border text-slate-700'
            }`}
          >
            Live Preview
          </button>
        </div>

        {/* TEMPLATE PICKER */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Template:</label>
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value as any)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
          >
            <option value="modern">Modern Standard</option>
            <option value="classic">Classic Executive</option>
            <option value="minimal">Minimal Clean</option>
            <option value="executive">Executive Corporate</option>
            <option value="professional">Professional Slate</option>
            <option value="creative">Creative Designer</option>
            <option value="ats">ATS Focused (ATS Friendly)</option>
            <option value="international">International Euro</option>
          </select>

          <label className="text-xs font-bold text-slate-700 ml-2">Color:</label>
          <input
            type="color"
            value={accentColor}
            onChange={(e) => setAccentColor(e.target.value)}
            className="w-7 h-7 rounded-lg cursor-pointer border border-slate-300 p-0.5"
          />
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSaveDraft}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </button>
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            onClick={handleExportPdf}
            disabled={isExporting}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {isExporting ? 'Exporting...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* TWO PANEL LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT PANEL: EDITOR */}
        <div className={`lg:col-span-6 space-y-6 ${activeTab === 'preview' ? 'hidden lg:block' : 'block'}`}>
          {/* PERSONAL INFO */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <h3 className="font-bold text-slate-900 text-base border-b pb-3 flex items-center justify-between">
              <span>Personal Information</span>
              <span className="text-xs text-slate-400 font-normal">Step 1 of 6</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={resume.personalInfo.fullName}
                  onChange={(e) => updatePersonalInfo('fullName', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Professional Title</label>
                <input
                  type="text"
                  placeholder="e.g. Software Engineer / Student"
                  value={resume.personalInfo.jobTitle}
                  onChange={(e) => updatePersonalInfo('jobTitle', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Email</label>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={resume.personalInfo.email}
                  onChange={(e) => updatePersonalInfo('email', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="Enter phone number"
                  value={resume.personalInfo.phone}
                  onChange={(e) => updatePersonalInfo('phone', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Location</label>
                <input
                  type="text"
                  placeholder="City, Country"
                  value={resume.personalInfo.location}
                  onChange={(e) => updatePersonalInfo('location', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">LinkedIn Profile</label>
                <input
                  type="text"
                  placeholder="linkedin.com/in/username"
                  value={resume.personalInfo.linkedin}
                  onChange={(e) => updatePersonalInfo('linkedin', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">GitHub Profile</label>
                <input
                  type="text"
                  placeholder="github.com/username"
                  value={resume.personalInfo.github}
                  onChange={(e) => updatePersonalInfo('github', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Portfolio / Website</label>
                <input
                  type="text"
                  placeholder="yourwebsite.com"
                  value={resume.personalInfo.portfolio}
                  onChange={(e) => updatePersonalInfo('portfolio', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* PROFESSIONAL SUMMARY */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3 shadow-sm">
            <h3 className="font-bold text-slate-900 text-base border-b pb-2">Professional Summary</h3>
            <textarea
              rows={4}
              placeholder="Write a brief 2-4 sentence overview of your background, key achievements, and skills..."
              value={resume.summary}
              onChange={(e) => setResume({ ...resume, summary: e.target.value })}
              className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 leading-relaxed"
            />
          </div>

          {/* WORK EXPERIENCE */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-slate-900 text-base">Work Experience</h3>
              <button
                onClick={addExperience}
                className="px-3 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-bold text-xs rounded-lg flex items-center gap-1 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Experience
              </button>
            </div>

            {resume.experience.map((exp, idx) => (
              <div key={exp.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 relative">
                <button
                  onClick={() => removeExperience(exp.id)}
                  className="absolute top-3 right-3 text-red-500 hover:text-red-700 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-400">Position #{idx + 1}</span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Job Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Software Engineer"
                      value={exp.jobTitle}
                      onChange={(e) => updateExperience(exp.id, 'jobTitle', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Company / Organization</label>
                    <input
                      type="text"
                      placeholder="e.g. Acme Corp"
                      value={exp.company}
                      onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Start Date</label>
                    <input
                      type="text"
                      placeholder="e.g. Jan 2022"
                      value={exp.startDate}
                      onChange={(e) => updateExperience(exp.id, 'startDate', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">End Date</label>
                    <input
                      type="text"
                      placeholder="e.g. Present"
                      disabled={exp.currentJob}
                      value={exp.currentJob ? 'Present' : exp.endDate}
                      onChange={(e) => updateExperience(exp.id, 'endDate', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white disabled:opacity-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Key Responsibilities & Accomplishments</label>
                  <textarea
                    rows={3}
                    placeholder="• Developed responsive web features...&#10;• Increased team efficiency by 25%..."
                    value={exp.description}
                    onChange={(e) => updateExperience(exp.id, 'description', e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* EDUCATION */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-slate-900 text-base">Education</h3>
              <button
                onClick={addEducation}
                className="px-3 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-bold text-xs rounded-lg flex items-center gap-1 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Education
              </button>
            </div>

            {resume.education.map((edu, idx) => (
              <div key={edu.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 relative">
                <button
                  onClick={() => removeEducation(edu.id)}
                  className="absolute top-3 right-3 text-red-500 hover:text-red-700 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-400">Education #{idx + 1}</span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">School / University</label>
                    <input
                      type="text"
                      placeholder="e.g. Stanford University"
                      value={edu.institution}
                      onChange={(e) => updateEducation(edu.id, 'institution', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Degree / Certification</label>
                    <input
                      type="text"
                      placeholder="e.g. B.S. Computer Science"
                      value={edu.degree}
                      onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Start Date</label>
                    <input
                      type="text"
                      placeholder="e.g. 2020"
                      value={edu.startDate}
                      onChange={(e) => updateEducation(edu.id, 'startDate', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">End Date / Expected</label>
                    <input
                      type="text"
                      placeholder="e.g. 2024"
                      value={edu.endDate}
                      onChange={(e) => updateEducation(edu.id, 'endDate', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* PROJECTS */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-slate-900 text-base">Key Projects</h3>
              <button
                onClick={addProject}
                className="px-3 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-bold text-xs rounded-lg flex items-center gap-1 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Project
              </button>
            </div>

            {resume.projects.map((proj, idx) => (
              <div key={proj.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 relative">
                <button
                  onClick={() => removeProject(proj.id)}
                  className="absolute top-3 right-3 text-red-500 hover:text-red-700 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-400">Project #{idx + 1}</span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Project Name</label>
                    <input
                      type="text"
                      placeholder="e.g. E-Commerce Platform"
                      value={proj.name}
                      onChange={(e) => updateProject(proj.id, 'name', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Technologies Used</label>
                    <input
                      type="text"
                      placeholder="e.g. React, Node.js, MongoDB"
                      value={proj.technologies}
                      onChange={(e) => updateProject(proj.id, 'technologies', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Description</label>
                  <textarea
                    rows={2}
                    placeholder="Briefly describe the project purpose and achievements..."
                    value={proj.description}
                    onChange={(e) => updateProject(proj.id, 'description', e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* SKILLS */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <h3 className="font-bold text-slate-900 text-base border-b pb-2">Skills</h3>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter a skill (e.g. TypeScript, Project Management)"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                onClick={addSkill}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {resume.skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold rounded-lg flex items-center gap-1.5"
                >
                  {skill}
                  <button onClick={() => removeSkill(idx)} className="hover:text-red-600">
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: LIVE PREVIEW */}
        <div className={`lg:col-span-6 sticky top-24 ${activeTab === 'editor' ? 'hidden lg:block' : 'block'}`}>
          <div className="bg-slate-800 p-4 sm:p-6 rounded-2xl shadow-2xl overflow-x-auto">
            <div className="flex items-center justify-between mb-4 text-xs font-semibold text-slate-400 border-b border-slate-700 pb-3">
              <span>A4 Document Preview</span>
              {template === 'ats' && (
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-bold rounded border border-emerald-500/40">
                  ATS Friendly Format
                </span>
              )}
            </div>

            {/* PREVIEW CONTAINER PRINT TARGET */}
            <div
              ref={previewRef}
              style={{
                fontFamily: fontFamily === 'serif' ? 'Georgia, serif' : fontFamily === 'mono' ? 'monospace' : 'system-ui, sans-serif',
              }}
              className="bg-white text-slate-900 p-8 sm:p-10 shadow-lg min-h-[842px] max-w-[595px] mx-auto text-sm space-y-6 select-text"
            >
              {/* HEADER / CONTACT INFO */}
              <div
                className={`pb-4 ${
                  template === 'minimal' || template === 'ats'
                    ? 'border-b border-slate-200'
                    : template === 'executive'
                    ? 'border-b-2'
                    : 'border-b-2'
                }`}
                style={{ borderColor: accentColor }}
              >
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: accentColor }}>
                  {resume.personalInfo.fullName || 'YOUR FULL NAME'}
                </h1>
                {resume.personalInfo.jobTitle && (
                  <p className="text-sm font-semibold text-slate-600 mt-1 uppercase tracking-wider">
                    {resume.personalInfo.jobTitle}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-2 font-medium">
                  {resume.personalInfo.email && <span>{resume.personalInfo.email}</span>}
                  {resume.personalInfo.phone && <span>• {resume.personalInfo.phone}</span>}
                  {resume.personalInfo.location && <span>• {resume.personalInfo.location}</span>}
                  {resume.personalInfo.linkedin && <span>• {resume.personalInfo.linkedin}</span>}
                  {resume.personalInfo.github && <span>• {resume.personalInfo.github}</span>}
                </div>
              </div>

              {/* SUMMARY */}
              {resume.summary.trim() && (
                <div className="space-y-1.5">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700 border-b border-slate-100 pb-1">
                    Professional Summary
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{resume.summary}</p>
                </div>
              )}

              {/* EXPERIENCE */}
              {resume.experience.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700 border-b border-slate-100 pb-1">
                    Work Experience
                  </h2>
                  {resume.experience.map((exp) => (
                    <div key={exp.id} className="space-y-1">
                      <div className="flex justify-between items-baseline">
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">{exp.jobTitle}</span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {exp.startDate} - {exp.currentJob ? 'Present' : exp.endDate}
                        </span>
                      </div>
                      {exp.company && (
                        <p className="text-xs font-semibold text-slate-600">{exp.company}</p>
                      )}
                      {exp.description && (
                        <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed mt-1">
                          {exp.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* EDUCATION */}
              {resume.education.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700 border-b border-slate-100 pb-1">
                    Education
                  </h2>
                  {resume.education.map((edu) => (
                    <div key={edu.id} className="space-y-0.5">
                      <div className="flex justify-between items-baseline">
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">{edu.degree || edu.institution}</span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {edu.startDate} - {edu.endDate}
                        </span>
                      </div>
                      {edu.degree && edu.institution && (
                        <p className="text-xs text-slate-600">{edu.institution}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* PROJECTS */}
              {resume.projects.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700 border-b border-slate-100 pb-1">
                    Key Projects
                  </h2>
                  {resume.projects.map((proj) => (
                    <div key={proj.id} className="space-y-0.5">
                      <div className="flex justify-between items-baseline">
                        <span className="font-bold text-slate-900 text-xs">{proj.name}</span>
                        {proj.technologies && (
                          <span className="text-[10px] text-slate-500 font-mono">{proj.technologies}</span>
                        )}
                      </div>
                      {proj.description && (
                        <p className="text-xs text-slate-700 leading-relaxed">{proj.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* SKILLS */}
              {resume.skills.length > 0 && (
                <div className="space-y-1.5">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700 border-b border-slate-100 pb-1">
                    Skills
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {resume.skills.map((s, i) => (
                      <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-800 text-xs font-medium rounded">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
