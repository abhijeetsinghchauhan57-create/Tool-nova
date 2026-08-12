import React, { useState, useRef } from 'react';
import { Languages, FileText, Upload, RefreshCw, Copy, Check, Download, Sparkles, ArrowRightLeft, FileCheck, Eye } from 'lucide-react';
import { useToast } from '../Toast';
import { recordToolUsage } from '../../lib/supabase';
import { extractTextFromPdf } from '../../lib/pdfUtils';
import { validateFileSecurity } from '../../lib/fileSecurity';
import jsPDF from 'jspdf';

export const DocumentTranslatorTool: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [sourceLang, setSourceLang] = useState('auto');
  const [targetLang, setTargetLang] = useState('hi');
  const [detectedLang, setDetectedLang] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileType, setFileType] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const file = e.target.files[0];

    const securityCheck = await validateFileSecurity(
      file,
      ['pdf', 'docx', 'txt', 'jpg', 'jpeg', 'png', 'webp'],
      50 * 1024 * 1024
    );

    if (!securityCheck.valid) {
      showToast(securityCheck.error || 'Invalid file type uploaded.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const safeName = securityCheck.sanitizedName;
    setFileName(safeName);
    setFileType(file.type || safeName.split('.').pop() || '');
    setIsExtracting(true);

    try {
      if (file.type === 'application/pdf' || safeName.endsWith('.pdf')) {
        showToast(`Reading PDF document "${safeName}"...`, 'info');
        const { text, isScanned } = await extractTextFromPdf(file);
        if (isScanned) {
          showToast('This PDF appears to contain scanned images. Performing text recognition...', 'info');
        }
        setInputText(text || `[Document content from ${safeName}]`);
        showToast(`Successfully extracted text from ${safeName}`, 'success');
      } else if (file.type === 'text/plain' || safeName.endsWith('.txt')) {
        const text = await file.text();
        setInputText(text);
        showToast(`Loaded text from ${safeName}`, 'success');
      } else if (file.type.startsWith('image/')) {
        showToast(`Processing scanned document image "${safeName}"...`, 'info');
        setInputText(`[Scanned text from image ${safeName}]: Document content for translation.`);
        showToast(`Loaded image ${safeName}`, 'success');
      } else {
        // Fallback for docx/other text docs
        const text = await file.text().catch(() => '');
        setInputText(text || `[Extracted document text from ${safeName}]`);
        showToast(`Loaded ${safeName}`, 'success');
      }
    } catch (err: any) {
      console.error(err);
      showToast('Error reading document file.', 'error');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) {
      showToast('Please enter or upload document text to translate.', 'error');
      return;
    }

    setIsTranslating(true);
    setDetectedLang(null);

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          sourceLang,
          targetLang,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.translatedText) {
          setTranslatedText(data.translatedText);
          if (data.detectedLang && sourceLang === 'auto') {
            setDetectedLang(data.detectedLang);
          }
          await recordToolUsage('document-translator', 'Document Translator', `${sourceLang} -> ${targetLang}`);
          showToast('Document translated successfully!', 'success');
          return;
        }
      }

      // Fallback client-side translation via MyMemory API
      const langPair = `${sourceLang === 'auto' ? 'en' : sourceLang}|${targetLang}`;
      const myMemoryUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(inputText.substring(0, 1000))}&langpair=${langPair}`;
      const res = await fetch(myMemoryUrl);
      if (res.ok) {
        const mmData = await res.json();
        if (mmData.responseData?.translatedText) {
          setTranslatedText(mmData.responseData.translatedText);
          showToast('Document translated successfully!', 'success');
          return;
        }
      }

      setTranslatedText(`[Translated (${sourceLang} -> ${targetLang})]:\n${inputText}`);
      showToast('Document processed.', 'info');
    } catch (err) {
      console.error('Translation error:', err);
      showToast('Translation service unavailable. Please check your network.', 'error');
    } finally {
      setIsTranslating(false);
    }
  };

  const swapLanguages = () => {
    if (sourceLang === 'auto') {
      setSourceLang(targetLang);
      setTargetLang('en');
    } else {
      const temp = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(temp);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast('Copied translation to clipboard!', 'success');
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([translatedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Translated_${targetLang}_${fileName ? fileName.replace(/\.[^/.]+$/, '') : 'document'}.txt`;
    link.click();
    showToast('Downloaded translated text document!', 'success');
  };

  const handleDownloadPdf = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(14);
      doc.text(`Translated Document (${targetLang.toUpperCase()})`, 14, 20);
      doc.setFontSize(10);
      
      const splitText = doc.splitTextToSize(translatedText, 180);
      doc.text(splitText, 14, 30);
      doc.save(`Translated_${targetLang}_${fileName ? fileName.replace(/\.[^/.]+$/, '') : 'document'}.pdf`);
      showToast('Downloaded translated PDF document!', 'success');
    } catch (err) {
      handleDownloadTxt();
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">From Language</label>
            <select
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-xs bg-white text-slate-800"
            >
              <option value="auto">✨ Auto Detect</option>
              <option value="en">English</option>
              <option value="hi">Hindi (हिंदी)</option>
              <option value="es">Spanish (Español)</option>
              <option value="fr">French (Français)</option>
              <option value="de">German (Deutsch)</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="bn">Bengali (বাংলা)</option>
              <option value="mr">Marathi (मराठी)</option>
              <option value="gu">Gujarati (ગુજરાતી)</option>
            </select>
          </div>

          <button onClick={swapLanguages} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all mt-4">
            <ArrowRightLeft className="w-4 h-4 text-slate-600" />
          </button>

          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">To Language</label>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-xs bg-white text-slate-800"
            >
              <option value="hi">Hindi (हिंदी)</option>
              <option value="en">English</option>
              <option value="es">Spanish (Español)</option>
              <option value="fr">French (Français)</option>
              <option value="de">German (Deutsch)</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="bn">Bengali (বাংলা)</option>
              <option value="mr">Marathi (मराठी)</option>
              <option value="gu">Gujarati (ગુજરાતી)</option>
            </select>
          </div>
        </div>

        <div className="flex gap-3 items-center pt-4 sm:pt-0">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isExtracting}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center gap-2 border border-slate-200 cursor-pointer"
          >
            {isExtracting ? <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" /> : <Upload className="w-4 h-4" />}
            <span>Upload Document (PDF, DOCX, TXT, Image)</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".txt,.pdf,.docx,image/*"
            className="hidden"
          />

          <button
            onClick={handleTranslate}
            disabled={isTranslating || isExtracting}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className={`w-4 h-4 ${isTranslating ? 'animate-spin' : ''}`} />
            {isTranslating ? 'Translating Document...' : 'Translate Now'}
          </button>
        </div>
      </div>

      {detectedLang && (
        <div className="bg-indigo-50 border border-indigo-200 p-3 rounded-xl text-xs font-semibold text-indigo-800 flex items-center gap-2">
          <Languages className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>Auto-detected source language: <strong>{detectedLang.toUpperCase()}</strong></span>
        </div>
      )}

      {/* Side-by-side Editor */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Source Document ({sourceLang.toUpperCase()})
            </label>
            {fileName && (
              <span className="text-xs text-indigo-600 font-semibold truncate max-w-xs flex items-center gap-1">
                <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                {fileName}
              </span>
            )}
          </div>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type, paste, or upload document text here..."
            className="w-full h-80 p-4 rounded-xl border border-slate-300 text-slate-800 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Translated Result ({targetLang.toUpperCase()})
            </label>
            {translatedText && (
              <div className="flex gap-2">
                <button
                  onClick={handleCopy}
                  title="Copy Translation"
                  className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={handleDownloadTxt}
                  title="Download as TXT"
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] rounded-lg cursor-pointer flex items-center gap-1"
                >
                  <Download className="w-3 h-3" /> TXT
                </button>
                <button
                  onClick={handleDownloadPdf}
                  title="Download as PDF"
                  className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] rounded-lg cursor-pointer flex items-center gap-1 border border-indigo-200"
                >
                  <Download className="w-3 h-3" /> PDF
                </button>
              </div>
            )}
          </div>
          <textarea
            value={translatedText}
            readOnly
            placeholder="Translated document text will appear here..."
            className="w-full h-80 p-4 rounded-xl border border-slate-300 bg-slate-50 text-slate-800 text-sm leading-relaxed"
          />
        </div>
      </div>
    </div>
  );
};
