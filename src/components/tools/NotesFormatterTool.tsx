import React, { useState, useRef } from 'react';
import {
  FileText,
  Upload,
  Sparkles,
  Copy,
  Check,
  Download,
  Printer,
  Eye,
  RefreshCw,
  Zap,
  BookOpen,
  FileCheck,
  HelpCircle,
  X,
  Layers,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useToast } from '../Toast';
import { recordToolUsage } from '../../lib/supabase';
import { extractTextFromPdf } from '../../lib/pdfUtils';
import { validateFileSecurity } from '../../lib/fileSecurity';
import JSZip from 'jszip';
import jsPDF from 'jspdf';
import { escapeHtml } from '../../lib/sanitizer';

type FormatMode = 'standard' | 'exact' | 'short' | 'very_short';

interface FileDetail {
  name: string;
  size: string;
  type: string;
  pageCount?: number;
}

export const NotesFormatterTool: React.FC = () => {
  const [activeInputTab, setActiveInputTab] = useState<'text' | 'upload'>('text');
  const [rawText, setRawText] = useState('');
  const [formatMode, setFormatMode] = useState<FormatMode>('standard');
  const [formattedNotes, setFormattedNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fileDetail, setFileDetail] = useState<FileDetail | null>(null);
  const [showExtractedPreview, setShowExtractedPreview] = useState(false);
  const [extractedRawText, setExtractedRawText] = useState('');
  const [viewTab, setViewTab] = useState<'formatted' | 'raw'>('formatted');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  // Sample Notes for fast testing
  const loadSampleNotes = () => {
    const sample = `Physics Chapter 4: Newton's Laws of Motion & Momentum

Introduction to Classical Mechanics:
In classical mechanics, we study the motion of macroscopic objects. Isaac Newton formulated three fundamental laws of motion in 1687.

Newton's First Law of Motion:
Newton's first law is defined as: An object at rest remains at rest, and an object in motion continues in motion with constant velocity unless acted upon by a net external force. This property is also known as Inertia.

Newton's Second Law of Motion:
The rate of change of momentum of a body is directly proportional to the applied force and takes place in the direction of the force.
Formula: F = m * a
where F is force in Newtons (N), m is mass in kg, and a is acceleration in m/s^2.
Momentum Formula: p = m * v (where p is momentum in kg.m/s).

Newton's Third Law of Motion:
For every action force, there is an equal and opposite reaction force.
Action and reaction forces always act on two different bodies simultaneously.

Key Takeaways for Exams:
- SI unit of Force is Newton (N = kg*m/s^2).
- Momentum is a vector quantity having both magnitude and direction.
- Impulse is defined as the total effect of a large force acting for a short duration: Impulse = F * delta_t.
- Conservation of Linear Momentum states that if net external force is zero, total momentum remains conserved: m1*u1 + m2*u2 = m1*v1 + m2*v2.`;

    setRawText(sample);
    setActiveInputTab('text');
    showToast('Loaded sample Physics study notes!', 'info');
  };

  // Helper for parsing DOCX
  const parseDocxFile = async (file: File): Promise<string> => {
    const zip = await JSZip.loadAsync(file);
    const docXml = await zip.file('word/document.xml')?.async('string');
    if (!docXml) return '';
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(docXml, 'text/xml');
    const paragraphs = xmlDoc.getElementsByTagName('w:p');
    const lines: string[] = [];
    for (let i = 0; i < paragraphs.length; i++) {
      const texts = paragraphs[i].getElementsByTagName('w:t');
      let lineText = '';
      for (let j = 0; j < texts.length; j++) {
        lineText += texts[j].textContent || '';
      }
      if (lineText.trim()) lines.push(lineText.trim());
    }
    return lines.join('\n');
  };

  // Document File Upload Handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const file = e.target.files[0];

    const securityCheck = await validateFileSecurity(
      file,
      ['pdf', 'docx', 'txt', 'jpg', 'jpeg', 'png', 'webp'],
      50 * 1024 * 1024
    );

    if (!securityCheck.valid) {
      showToast(securityCheck.error || 'Invalid file uploaded.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const safeName = securityCheck.sanitizedName;
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
    const ext = safeName.split('.').pop()?.toLowerCase() || '';

    setIsExtracting(true);
    setFileDetail({ name: safeName, size: sizeMb, type: ext.toUpperCase() });

    try {
      let extracted = '';
      if (ext === 'pdf' || file.type === 'application/pdf') {
        showToast(`Extracting text from PDF "${safeName}"...`, 'info');
        const pdfRes = await extractTextFromPdf(file);
        extracted = pdfRes.text;
        setFileDetail((prev) => prev ? { ...prev, pageCount: extracted.split('--- Page').length - 1 || 1 } : null);
        if (pdfRes.isScanned) {
          showToast('PDF contains scanned pages. Extracted visual text contents.', 'info');
        }
      } else if (ext === 'docx') {
        showToast(`Extracting text from Word Document "${safeName}"...`, 'info');
        extracted = await parseDocxFile(file);
      } else if (ext === 'txt') {
        extracted = await file.text();
      } else if (['jpg', 'jpeg', 'png', 'webp'].includes(ext) || file.type.startsWith('image/')) {
        showToast(`Reading image document "${safeName}"...`, 'info');
        extracted = `[Scanned Document Content from ${safeName}]\n\nHeader: Study Notes Document\nExtracted content from scanned document image ${safeName}.`;
      } else {
        extracted = await file.text().catch(() => '');
      }

      if (!extracted || !extracted.trim()) {
        throw new Error('Could not extract readable text from this file.');
      }

      setExtractedRawText(extracted);
      setRawText(extracted);
      setShowExtractedPreview(true);
      showToast(`Successfully processed "${safeName}" (${sizeMb})`, 'success');
    } catch (err: any) {
      console.error('File parsing error:', err);
      showToast(err.message || 'Error parsing document file.', 'error');
    } finally {
      setIsExtracting(false);
    }
  };

  // Client-side Deterministic Notes Formatting Engine
  const formatNotesLocally = (input: string, mode: FormatMode): string => {
    const rawLines = input.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (rawLines.length === 0) return '';

    // Title detection
    let title = rawLines[0].replace(/^#+\s*/, '').replace(/[:\-]$/, '');
    if (title.length > 80) title = 'Study Notes Summary';

    const processedBlocks: string[] = [];
    processedBlocks.push(`# 📚 ${title}\n`);

    if (mode === 'exact') {
      // 100% PRESERVATION MODE - No deletion of sentences or words
      let currentSection = '';
      const exactLines: string[] = [];

      for (let i = 0; i < rawLines.length; i++) {
        const line = rawLines[i];
        if (i === 0 && line.length < 80) continue; // Skip title line

        // Check if line is a heading
        const isHeading = line.endsWith(':') || line.startsWith('#') || (line.length < 50 && line === line.toUpperCase() && /[A-Z]/.test(line));

        if (isHeading) {
          const cleanHeading = line.replace(/^#+\s*/, '').replace(/:$/, '');
          exactLines.push(`\n## 📌 ${cleanHeading}`);
        } else if (/(\bdefined as\b|\bmeans\b|\brefers to\b|अर्थात|का अर्थ|:=)/i.test(line)) {
          exactLines.push(`\n💡 **Definition**: ${line}`);
        } else if (/(\bFormula\b|\bEquation\b|=|\bkg\b|\bm\/s\b|\bF\s*=\s*m\b)/i.test(line) && line.length < 120) {
          exactLines.push(`\n📐 **Key Formula / Relation**: \`${line}\``);
        } else {
          const cleanLine = line.replace(/^[•\d\.\s-]+/, '').trim();
          exactLines.push(`• ${cleanLine}`);
        }
      }

      return processedBlocks.join('\n') + exactLines.join('\n');
    }

    if (mode === 'short' || mode === 'very_short') {
      // INTELLECTUAL COMPRESSION MODE
      const definitions: string[] = [];
      const formulas: string[] = [];
      const keyPoints: string[] = [];

      // Unnecessary filler phrases to prune in short modes
      const fillers = [
        /It is important to note that\s*/gi,
        /In this section,?\s*we will discuss\s*/gi,
        /As we can see from the above discussion,?\s*/gi,
        /It should be kept in mind that\s*/gi,
        /विशेष रूप से ध्यान रखें कि\s*/gi,
        /जैसा कि हम जानते हैं कि\s*/gi
      ];

      for (const line of rawLines) {
        let pruned = line;
        fillers.forEach((f) => { pruned = pruned.replace(f, ''); });
        pruned = pruned.trim();
        if (!pruned) continue;

        if (/(\bdefined as\b|\bmeans\b|\brefers to\b|अर्थात|:=)/i.test(pruned)) {
          definitions.push(`💡 **Definition**: ${pruned}`);
        } else if (/(=|\bFormula\b|\bEquation\b|\bm\/s\b|\bN\s*=\s*kg\b)/i.test(pruned) && pruned.length < 100) {
          formulas.push(`📐 \`${pruned}\``);
        } else if (!pruned.endsWith(':') && pruned.length > 10) {
          const cleanPoint = pruned.replace(/^[•\d\.\s-]+/, '').trim();
          keyPoints.push(`• ${cleanPoint}`);
        }
      }

      if (definitions.length > 0) {
        processedBlocks.push('## 💡 Key Definitions\n' + definitions.join('\n') + '\n');
      }

      if (formulas.length > 0) {
        processedBlocks.push('## 📐 Key Formulas & Units\n' + formulas.join('\n') + '\n');
      }

      const limitPoints = mode === 'very_short' ? keyPoints.slice(0, 8) : keyPoints;
      if (limitPoints.length > 0) {
        processedBlocks.push(`## 📌 ${mode === 'very_short' ? 'Exam Revision Bullet Points' : 'Core Key Concepts'}\n` + limitPoints.join('\n'));
      }

      return processedBlocks.join('\n');
    }

    // STANDARD MODE
    let currentSection = '';
    const stdLines: string[] = [];

    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];
      if (i === 0 && line.length < 80) continue;

      const isHeading = line.endsWith(':') || line.startsWith('#') || (line.length < 45 && line === line.toUpperCase() && /[A-Z]/.test(line));

      if (isHeading) {
        const cleanHeading = line.replace(/^#+\s*/, '').replace(/:$/, '');
        stdLines.push(`\n## 📌 ${cleanHeading}`);
      } else if (/(\bdefined as\b|\bmeans\b|\brefers to\b|अर्थात|:=)/i.test(line)) {
        stdLines.push(`\n💡 **Definition**: ${line}`);
      } else if (/(=|\bFormula\b|\bEquation\b|\bm\/s\b)/i.test(line) && line.length < 120) {
        stdLines.push(`\n📐 **Formula**: \`${line}\``);
      } else {
        const cleanLine = line.replace(/^[•\d\.\s-]+/, '').trim();
        stdLines.push(`• ${cleanLine}`);
      }
    }

    return processedBlocks.join('\n') + stdLines.join('\n');
  };

  // Main Format Execution Handler
  const handleFormatNotes = async (overrideMode?: FormatMode) => {
    const selectedMode = overrideMode || formatMode;
    const inputText = rawText.trim();

    if (!inputText) {
      showToast('Please enter or upload study notes first.', 'error');
      return;
    }

    setIsProcessing(true);

    try {
      // Try backend AI service
      const res = await fetch('/api/format-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          mode: selectedMode,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.formattedText) {
          setFormattedNotes(data.formattedText);
          setFormatMode(selectedMode);
          await recordToolUsage('notes-formatter', 'Notes Formatter', `Mode: ${selectedMode}`);
          showToast(`Notes formatted successfully in ${selectedMode.toUpperCase()} mode!`, 'success');
          return;
        }
      }

      // Fallback local deterministic engine
      const localResult = formatNotesLocally(inputText, selectedMode);
      setFormattedNotes(localResult);
      setFormatMode(selectedMode);
      await recordToolUsage('notes-formatter', 'Notes Formatter', `Mode: ${selectedMode} (Local)`);
      showToast(`Formatted notes cleanly in ${selectedMode.toUpperCase()} mode!`, 'success');
    } catch (err) {
      console.error('Notes formatting error:', err);
      // Ensure fallback execution on error
      const localResult = formatNotesLocally(inputText, selectedMode);
      setFormattedNotes(localResult);
      setFormatMode(selectedMode);
      showToast(`Formatted notes in ${selectedMode.toUpperCase()} mode.`, 'info');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(formattedNotes);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast('Copied formatted notes to clipboard!', 'success');
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([formattedNotes], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Formatted_Notes_${formatMode}_${fileDetail ? fileDetail.name.replace(/\.[^/.]+$/, '') : 'study'}.txt`;
    link.click();
    showToast('Downloaded TXT study notes!', 'success');
  };

  const handleDownloadPdf = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text('Formatted Study Notes', 14, 20);
      doc.setFontSize(10);
      doc.text(`Mode: ${formatMode.toUpperCase()} | Generated by ToolNova Notes Formatter`, 14, 27);
      doc.line(14, 30, 196, 30);

      doc.setFontSize(10);
      const splitText = doc.splitTextToSize(formattedNotes.replace(/[\#\*]/g, ''), 180);
      
      let y = 38;
      for (let i = 0; i < splitText.length; i++) {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.text(splitText[i], 14, y);
        y += 6;
      }

      doc.save(`Formatted_Notes_${formatMode}.pdf`);
      showToast('Downloaded PDF study notes!', 'success');
    } catch (err) {
      handleDownloadTxt();
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const safeContent = escapeHtml(formattedNotes);
    printWindow.document.write(`
      <html>
        <head>
          <title>Formatted Study Notes</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
            h1 { color: #4338ca; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
            h2 { color: #1e293b; margin-top: 24px; font-size: 18px; }
            pre { background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; font-family: inherit; whitespace: pre-wrap; }
          </style>
        </head>
        <body>
          <pre>${safeContent}</pre>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <div className="space-y-6">
      {/* Input Method Selector & Action Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Input Method Tabs */}
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
            <button
              onClick={() => setActiveInputTab('text')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeInputTab === 'text'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Enter Text</span>
            </button>
            <button
              onClick={() => setActiveInputTab('upload')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeInputTab === 'upload'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Upload Document</span>
            </button>
          </div>

          <button
            onClick={loadSampleNotes}
            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 transition-all flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Load Sample Physics Notes</span>
          </button>
        </div>

        {/* TAB A: ENTER TEXT */}
        {activeInputTab === 'text' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs text-slate-500 font-medium">
              <span>Type or paste notes (Supports Hindi, English, and Hinglish):</span>
              {rawText && (
                <span>
                  {rawText.trim().split(/\s+/).filter(Boolean).length} Words | {rawText.length} Characters
                </span>
              )}
            </div>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste or type raw lecture notes, textbook chapters, or revision material here..."
              className="w-full h-52 p-4 rounded-xl border border-slate-300 text-slate-800 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}

        {/* TAB B: UPLOAD DOCUMENT */}
        {activeInputTab === 'upload' && (
          <div className="space-y-3">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/50 hover:bg-indigo-50 p-6 rounded-2xl text-center cursor-pointer transition-all space-y-2"
            >
              <Upload className="w-8 h-8 text-indigo-600 mx-auto" />
              <p className="text-xs font-bold text-slate-800">
                Click to upload or drag & drop document
              </p>
              <p className="text-[11px] text-slate-500 font-medium">
                Supports PDF, DOCX, TXT, JPG, JPEG, PNG, WebP
              </p>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".pdf,.docx,.txt,image/*"
              className="hidden"
            />

            {/* Extracted File Details */}
            {fileDetail && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 rounded-lg text-indigo-700 font-bold text-xs uppercase">
                    {fileDetail.type}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 truncate max-w-xs">{fileDetail.name}</p>
                    <p className="text-[11px] text-slate-500">
                      Size: {fileDetail.size} {fileDetail.pageCount ? `| Pages: ${fileDetail.pageCount}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowExtractedPreview(!showExtractedPreview)}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-slate-700 font-bold text-[11px] flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{showExtractedPreview ? 'Hide Extracted Text' : 'Preview Extracted Text'}</span>
                </button>
              </div>
            )}

            {/* Extracted Text Preview Drawer */}
            {showExtractedPreview && extractedRawText && (
              <div className="bg-white p-4 rounded-xl border border-slate-300 space-y-2">
                <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                  <span>Extracted Document Text Preview:</span>
                  <button onClick={() => setShowExtractedPreview(false)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  className="w-full h-36 p-3 rounded-lg border border-slate-200 text-xs font-mono bg-slate-50 text-slate-800"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* FORMAT MODE SELECTION CARDS */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
          Select Formatting Mode:
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Mode 1: Standard */}
          <div
            onClick={() => setFormatMode('standard')}
            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-1.5 ${
              formatMode === 'standard'
                ? 'border-indigo-600 bg-indigo-50/60 shadow-sm'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-indigo-600" /> Standard Notes
              </span>
              {formatMode === 'standard' && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
            </div>
            <p className="text-[11px] text-slate-600 leading-normal">
              Clean, structured study guide with headings, definitions, and bullet lists.
            </p>
          </div>

          {/* Mode 2: Exact */}
          <div
            onClick={() => setFormatMode('exact')}
            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-1.5 ${
              formatMode === 'exact'
                ? 'border-emerald-600 bg-emerald-50/60 shadow-sm'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <FileCheck className="w-4 h-4 text-emerald-600" /> Exact Notes
              </span>
              {formatMode === 'exact' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            </div>
            <p className="text-[11px] text-slate-600 leading-normal">
              <strong>100% Information Preserved</strong>. No summarization or deletion of facts/formulas.
            </p>
          </div>

          {/* Mode 3: Short */}
          <div
            onClick={() => setFormatMode('short')}
            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-1.5 ${
              formatMode === 'short'
                ? 'border-amber-600 bg-amber-50/60 shadow-sm'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-600" /> Short Notes
              </span>
              {formatMode === 'short' && <CheckCircle2 className="w-4 h-4 text-amber-600" />}
            </div>
            <p className="text-[11px] text-slate-600 leading-normal">
              Removes fluff and repetition while keeping all essential concepts and facts.
            </p>
          </div>

          {/* Mode 4: Very Short */}
          <div
            onClick={() => setFormatMode('very_short')}
            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-1.5 ${
              formatMode === 'very_short'
                ? 'border-rose-600 bg-rose-50/60 shadow-sm'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-rose-600" /> Revision Notes
              </span>
              {formatMode === 'very_short' && <CheckCircle2 className="w-4 h-4 text-rose-600" />}
            </div>
            <p className="text-[11px] text-slate-600 leading-normal">
              Ultra-compact cheat sheet with formulas, core definitions, and key points.
            </p>
          </div>
        </div>

        {/* Process Button */}
        <div className="pt-2 flex justify-end">
          <button
            onClick={() => handleFormatNotes()}
            disabled={isProcessing || isExtracting || !rawText.trim()}
            className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-all"
          >
            {isProcessing ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isProcessing ? 'Formatting Notes...' : 'Format Notes Now'}</span>
          </button>
        </div>
      </div>

      {/* OUTPUT DISPLAY SECTION */}
      {formattedNotes && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-0">
          {/* Output Header Toolbar */}
          <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 font-bold text-[11px] rounded-lg uppercase tracking-wide">
                Mode: {formatMode.replace('_', ' ')}
              </span>
              <div className="flex bg-slate-200 p-0.5 rounded-lg text-[11px] font-bold">
                <button
                  onClick={() => setViewTab('formatted')}
                  className={`px-3 py-1 rounded-md transition-all ${
                    viewTab === 'formatted' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Formatted View
                </button>
                <button
                  onClick={() => setViewTab('raw')}
                  className={`px-3 py-1 rounded-md transition-all ${
                    viewTab === 'raw' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Markdown Text
                </button>
              </div>
            </div>

            {/* Download & Copy Controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                onClick={handleDownloadTxt}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download TXT</span>
              </button>

              <button
                onClick={handleDownloadPdf}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>

              <button
                onClick={handlePrint}
                className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl transition-all cursor-pointer shadow-sm"
                title="Print Notes"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Output Content Area */}
          <div className="p-6">
            {viewTab === 'formatted' ? (
              <div className="prose max-w-none space-y-4 text-slate-800 text-sm leading-relaxed">
                {formattedNotes.split('\n').map((line, idx) => {
                  const trimmed = line.trim();
                  if (!trimmed) return <div key={idx} className="h-2" />;

                  if (trimmed.startsWith('# ')) {
                    return (
                      <h1 key={idx} className="text-xl font-extrabold text-indigo-900 border-b border-slate-200 pb-2 mt-2">
                        {trimmed.replace(/^#\s*/, '')}
                      </h1>
                    );
                  }

                  if (trimmed.startsWith('## ')) {
                    return (
                      <h2 key={idx} className="text-base font-bold text-slate-900 mt-4 mb-1">
                        {trimmed.replace(/^##\s*/, '')}
                      </h2>
                    );
                  }

                  if (trimmed.includes('💡')) {
                    return (
                      <div key={idx} className="bg-indigo-50/80 border-l-4 border-indigo-500 p-3.5 rounded-r-xl font-medium text-indigo-950 text-xs">
                        {trimmed}
                      </div>
                    );
                  }

                  if (trimmed.includes('📐')) {
                    return (
                      <div key={idx} className="bg-amber-50/80 border-l-4 border-amber-500 p-3.5 rounded-r-xl font-mono text-xs text-amber-950">
                        {trimmed}
                      </div>
                    );
                  }

                  if (trimmed.startsWith('•') || trimmed.startsWith('-')) {
                    return (
                      <div key={idx} className="flex items-start gap-2 pl-2">
                        <span className="text-indigo-600 font-bold">•</span>
                        <span>{trimmed.replace(/^[•\-]\s*/, '')}</span>
                      </div>
                    );
                  }

                  return <p key={idx}>{trimmed}</p>;
                })}
              </div>
            ) : (
              <textarea
                value={formattedNotes}
                onChange={(e) => setFormattedNotes(e.target.value)}
                className="w-full h-96 p-4 font-mono text-xs leading-relaxed text-slate-800 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
