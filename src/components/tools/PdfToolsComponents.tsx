import React, { useState, useEffect } from 'react';
import { 
  FileText, Download, Sliders, RefreshCw, Layers, Scissors, RotateCw, 
  Copy, FileCode2, Image as ImageIcon, Info, Check, Trash2, ArrowUp, ArrowDown, 
  Sparkles, Zap, AlertTriangle, ShieldCheck, Eye, FileArchive
} from 'lucide-react';
import { PDFDocument, degrees, PageSizes } from 'pdf-lib';
import { useToast } from '../Toast';
import { CommonFileUploader } from './CommonFileUploader';
import { recordToolUsage } from '../../lib/supabase';
import {
  generatePdfThumbnails,
  extractTextFromPdf,
  getPdfMetadata,
  parsePageRanges,
  formatPageRanges,
  convertPdfPagesToImages,
  zipFiles,
  compressPdfFile,
  PdfMetadata,
} from '../../lib/pdfUtils';

// ============================================================================
// 1. PDF COMPRESSOR TOOL (ADVANCED)
// ============================================================================
export const CompressPdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [thumbnails, setThumbnails] = useState<{ pageNumber: number; dataUrl: string }[]>([]);
  
  // Compression Settings
  const [level, setLevel] = useState<'max_quality' | 'high_quality' | 'balanced' | 'strong' | 'max_compress' | 'custom'>('balanced');
  const [customQuality, setCustomQuality] = useState<number>(60);
  const [dpi, setDpi] = useState<number>(150);
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [removeMetadata, setRemoveMetadata] = useState<boolean>(true);
  const [targetMb, setTargetMb] = useState<string>('');

  // States
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [compressedBlob, setCompressedBlob] = useState<Blob | null>(null);
  const [metrics, setMetrics] = useState<{
    originalSize: number;
    compressedSize: number;
    savedSize: number;
    reductionPercent: number;
    timeMs: number;
    notice?: string;
  } | null>(null);

  const { showToast } = useToast();

  const handleFileSelect = async (files: File[]) => {
    if (!files || files.length === 0) return;
    const selected = files[0];

    if (!selected.name.toLowerCase().endsWith('.pdf') && selected.type !== 'application/pdf') {
      showToast('Please select a valid PDF document.', 'error');
      return;
    }

    try {
      setFile(selected);
      setCompressedBlob(null);
      setMetrics(null);

      const buffer = await selected.arrayBuffer();
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      setPageCount(pdfDoc.getPageCount());

      // Generate page thumbnails asynchronously
      const thumbs = await generatePdfThumbnails(selected, 6);
      setThumbnails(thumbs);
      showToast(`Loaded "${selected.name}" successfully!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to read PDF file. File might be corrupted or password-protected.', 'error');
    }
  };

  const processCompression = async () => {
    if (!file) return;
    setIsProcessing(true);
    setStatusMessage('Initializing compression pipeline...');
    const startTime = performance.now();

    try {
      const parsedTargetMb = targetMb.trim() ? parseFloat(targetMb) : undefined;

      const res = await compressPdfFile(file, {
        level,
        customQuality,
        dpi,
        grayscale,
        removeMetadata,
        targetMb: parsedTargetMb,
        onProgress: (p) => {
          setStatusMessage(p.message);
        },
      });

      const endTime = performance.now();

      // Verify Blob
      if (!res.blob || res.blob.size === 0) {
        throw new Error('Compression returned an empty file.');
      }

      setCompressedBlob(res.blob);
      setMetrics({
        originalSize: res.originalSize,
        compressedSize: res.blob.size, // REAL exact bytes from generated Blob
        savedSize: res.savedSize,
        reductionPercent: res.reductionPercent,
        timeMs: Math.round(endTime - startTime),
        notice: res.message,
      });

      await recordToolUsage('compress-pdf', 'PDF Compressor', file.name);

      if (res.isReduced) {
        showToast(`PDF compressed successfully! Saved ${res.reductionPercent}% space.`, 'success');
      } else {
        showToast(res.message || 'PDF processing completed.', 'info');
      }
    } catch (err: any) {
      console.error('PDF compression error:', err);
      showToast(err?.message || 'An error occurred during PDF compression.', 'error');
    } finally {
      setIsProcessing(false);
      setStatusMessage('');
    }
  };

  const handleDownload = () => {
    if (!compressedBlob || !file) return;

    if (!(compressedBlob instanceof Blob) || compressedBlob.size === 0) {
      showToast('Compressed PDF file is invalid or missing.', 'error');
      return;
    }

    const url = URL.createObjectURL(compressedBlob);
    const link = document.createElement('a');
    link.href = url;
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    link.download = `ToolNova_Compressed_${baseName}.pdf`;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Downloaded compressed PDF!', 'success');
  };

  return (
    <div className="space-y-8">
      {!file ? (
        <CommonFileUploader
          accept=".pdf,application/pdf"
          onFilesSelected={handleFileSelect}
          iconType="pdf"
          title="Choose a PDF file to compress"
          subtitle="Supports all standard PDF documents. Files are processed safely on your device."
        />
      ) : (
        <div className="space-y-6">
          {/* FILE SUMMARY CARD */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center font-bold">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">{file.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB • {pageCount} {pageCount === 1 ? 'Page' : 'Pages'}
                </p>
              </div>
            </div>

            <button
              onClick={() => { setFile(null); setCompressedBlob(null); setMetrics(null); }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all"
            >
              Change File
            </button>
          </div>

          {/* PAGE THUMBNAILS PREVIEW */}
          {thumbnails.length > 0 && (
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
              <p className="text-xs font-bold text-slate-700 mb-3 uppercase tracking-wider">Document Preview</p>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {thumbnails.map((t) => (
                  <div key={t.pageNumber} className="bg-white p-2 rounded-xl border border-slate-200 text-center shadow-xs">
                    <img src={t.dataUrl} alt={`Page ${t.pageNumber}`} className="w-full h-24 object-contain rounded border mb-1" />
                    <span className="text-[10px] font-bold text-slate-500">Page {t.pageNumber}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COMPRESSION LEVEL SELECTION */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6 shadow-sm">
            <h3 className="font-bold text-slate-900 text-base border-b pb-3">Compression Level Settings</h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {[
                { id: 'max_quality', label: 'Max Quality', sub: '~10-20% smaller' },
                { id: 'high_quality', label: 'High Quality', sub: '~30-40% smaller' },
                { id: 'balanced', label: 'Balanced', sub: 'Recommended' },
                { id: 'strong', label: 'Strong', sub: '~60-70% smaller' },
                { id: 'max_compress', label: 'Max Compress', sub: '~80% smaller' },
                { id: 'custom', label: 'Custom', sub: 'Manual Slider' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setLevel(item.id as any)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    level === item.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md scale-[1.02]'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="font-bold text-xs">{item.label}</p>
                  <p className={`text-[10px] mt-0.5 ${level === item.id ? 'text-indigo-100' : 'text-slate-500'}`}>
                    {item.sub}
                  </p>
                </button>
              ))}
            </div>

            {/* TARGET SIZE & ADDITIONAL SETTINGS */}
            <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Target Max File Size (MB) <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    placeholder="e.g. 7.0"
                    value={targetMb}
                    onChange={(e) => setTargetMb(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-bold text-slate-500">MB</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Target size is used as an optimization goal. Output size is measured directly from generated file.
                </p>
              </div>

              <div className="flex flex-col justify-center space-y-2 pt-1">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="compressGray"
                    checked={grayscale}
                    onChange={(e) => setGrayscale(e.target.checked)}
                    className="rounded text-indigo-600 cursor-pointer"
                  />
                  <label htmlFor="compressGray" className="text-xs font-medium text-slate-700 cursor-pointer">
                    Convert document images to Grayscale
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="compressMeta"
                    checked={removeMetadata}
                    onChange={(e) => setRemoveMetadata(e.target.checked)}
                    className="rounded text-indigo-600 cursor-pointer"
                  />
                  <label htmlFor="compressMeta" className="text-xs font-medium text-slate-700 cursor-pointer">
                    Strip metadata tags
                  </label>
                </div>
              </div>
            </div>

            {/* CUSTOM SETTINGS PANEL */}
            {level === 'custom' && (
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <div>
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-700 mb-2">
                    <span>Quality vs Size Slider ({customQuality}%)</span>
                    <span>{customQuality > 50 ? 'Higher Quality' : 'Smaller File'}</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="90"
                    value={customQuality}
                    onChange={(e) => setCustomQuality(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t pt-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Resolution / DPI</label>
                    <select
                      value={dpi}
                      onChange={(e) => setDpi(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                    >
                      <option value={72}>72 DPI (Screen)</option>
                      <option value={96}>96 DPI (Web Standard)</option>
                      <option value={150}>150 DPI (Balanced)</option>
                      <option value={200}>200 DPI (High Print)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={processCompression}
              disabled={isProcessing}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>{statusMessage || 'Compressing PDF Document...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Compress PDF Now</span>
                </>
              )}
            </button>
          </div>

          {/* RESULTS DISPLAY */}
          {metrics && (
            <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl space-y-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-base">
                  <Check className="w-5 h-5 text-emerald-600" />
                  <span>Compression Complete!</span>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                  Saved {metrics.reductionPercent}% Space
                </span>
              </div>

              {metrics.notice && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium p-3 rounded-xl flex items-center gap-2">
                  <Info className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>{metrics.notice}</span>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div className="bg-white p-3.5 rounded-xl border border-emerald-100">
                  <p className="text-xs text-slate-500 font-medium">Original Size</p>
                  <p className="text-lg font-bold text-slate-800 mt-1">
                    {(metrics.originalSize / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-emerald-100">
                  <p className="text-xs text-slate-500 font-medium">Compressed Size</p>
                  <p className="text-lg font-bold text-emerald-600 mt-1">
                    {(metrics.compressedSize / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-emerald-100">
                  <p className="text-xs text-slate-500 font-medium">Space Saved</p>
                  <p className="text-lg font-bold text-indigo-600 mt-1">
                    {(metrics.savedSize / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-emerald-100">
                  <p className="text-xs text-slate-500 font-medium">Process Time</p>
                  <p className="text-lg font-bold text-slate-800 mt-1">{metrics.timeMs} ms</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleDownload}
                  className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Compressed PDF
                </button>
                <button
                  onClick={processCompression}
                  className="px-5 py-3.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-emerald-300 transition-all cursor-pointer"
                >
                  Compress Again
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. PDF TO IMAGE / PDF TO JPG TOOL
// ============================================================================
export const PdfToImageTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [thumbnails, setThumbnails] = useState<{ pageNumber: number; dataUrl: string }[]>([]);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);

  // Conversion options
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState<number>(0.85);
  const [dpi, setDpi] = useState<number>(150);
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [rangeInput, setRangeInput] = useState<string>('');

  // Output
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [convertedImages, setConvertedImages] = useState<{ pageNumber: number; blob: Blob; fileName: string }[]>([]);

  const { showToast } = useToast();

  const handleFileSelect = async (files: File[]) => {
    if (!files || files.length === 0) return;
    const selected = files[0];

    if (!selected.name.toLowerCase().endsWith('.pdf') && selected.type !== 'application/pdf') {
      showToast('Please select a valid PDF file.', 'error');
      return;
    }

    try {
      setFile(selected);
      setConvertedImages([]);

      const buffer = await selected.arrayBuffer();
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const count = pdfDoc.getPageCount();
      setPageCount(count);

      // Select all pages by default
      const allNums = Array.from({ length: count }, (_, i) => i + 1);
      setSelectedPages(allNums);
      setRangeInput(formatPageRanges(allNums));

      const thumbs = await generatePdfThumbnails(selected, 20);
      setThumbnails(thumbs);
      showToast(`Loaded "${selected.name}" with ${count} ${count === 1 ? 'page' : 'pages'}!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Error reading PDF file. File might be corrupted or encrypted.', 'error');
    }
  };

  const handlePageToggle = (pageNum: number) => {
    let nextPages: number[];
    if (selectedPages.includes(pageNum)) {
      nextPages = selectedPages.filter((p) => p !== pageNum);
    } else {
      nextPages = [...selectedPages, pageNum].sort((a, b) => a - b);
    }
    setSelectedPages(nextPages);
    setRangeInput(formatPageRanges(nextPages));
  };

  const handleSelectAll = () => {
    const allNums = Array.from({ length: pageCount }, (_, i) => i + 1);
    setSelectedPages(allNums);
    setRangeInput(formatPageRanges(allNums));
  };

  const handleDeselectAll = () => {
    setSelectedPages([]);
    setRangeInput('');
  };

  const handleRangeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setRangeInput(val);
    if (val.trim() && pageCount > 0) {
      const parsed = parsePageRanges(val, pageCount);
      if (parsed.valid) {
        setSelectedPages(parsed.pages);
      }
    }
  };

  const handleApplyRangeStr = () => {
    if (!rangeInput.trim()) {
      showToast('Invalid page range. Please enter something like 1-3,5,7-9.', 'error');
      return;
    }
    const parsed = parsePageRanges(rangeInput, pageCount);
    if (parsed.valid) {
      setSelectedPages(parsed.pages);
      setRangeInput(formatPageRanges(parsed.pages));
      showToast(`Selected ${parsed.pages.length} ${parsed.pages.length === 1 ? 'page' : 'pages'}.`, 'info');
    } else {
      showToast(parsed.error || 'Invalid page range. Please enter something like 1-3,5,7-9.', 'error');
    }
  };

  const processConversion = async () => {
    if (!file) {
      showToast('Please select a PDF file.', 'error');
      return;
    }

    if (rangeInput.trim()) {
      const parsed = parsePageRanges(rangeInput, pageCount);
      if (!parsed.valid) {
        showToast(parsed.error || 'Invalid page range. Please enter something like 1-3,5,7-9.', 'error');
        return;
      }
    }

    if (selectedPages.length === 0) {
      showToast('Please select at least one page to convert.', 'error');
      return;
    }

    setIsProcessing(true);
    try {
      const results = await convertPdfPagesToImages(file, selectedPages, format, quality, dpi, grayscale);
      setConvertedImages(results);

      await recordToolUsage('pdf-to-jpg', 'PDF to Image', file.name);
      showToast(`Successfully converted ${results.length} ${results.length === 1 ? 'page' : 'pages'} to images!`, 'success');
    } catch (err: any) {
      console.error('PDF Conversion error:', err);
      showToast(err?.message || 'Failed to convert PDF pages.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = (img: { blob: Blob; fileName: string }) => {
    const url = URL.createObjectURL(img.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = img.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAllZip = async () => {
    if (convertedImages.length === 0) return;
    const zipBlob = await zipFiles(convertedImages.map((i) => ({ name: i.fileName, blob: i.blob })));
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ToolNova_Images_${file?.name.replace(/\.[^/.]+$/, '')}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded ZIP archive!', 'success');
  };

  const formatExt = format === 'image/jpeg' ? 'JPG' : format === 'image/png' ? 'PNG' : 'WEBP';

  return (
    <div className="space-y-8">
      {!file ? (
        <CommonFileUploader
          accept=".pdf,application/pdf"
          onFilesSelected={handleFileSelect}
          iconType="pdf"
          title="Choose a PDF file to convert to Images"
          subtitle="Convert PDF pages into high quality JPG, PNG, or WEBP images"
        />
      ) : (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">{file.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {(file.size / (1024 * 1024)).toFixed(2)} MB • {pageCount} Total Pages • {selectedPages.length} Selected
              </p>
            </div>
            <button
              onClick={() => { setFile(null); setConvertedImages([]); }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all"
            >
              Change File
            </button>
          </div>

          {/* OPTIONS PANEL */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <h3 className="font-bold text-slate-900 text-base border-b pb-2">Image Export Settings</h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Image Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  <option value="image/jpeg">JPG / JPEG</option>
                  <option value="image/png">PNG (Lossless)</option>
                  <option value="image/webp">WEBP (Web Ready)</option>
                </select>
              </div>

              {format !== 'image/png' ? (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Quality Setting</label>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value={0.3}>Low (30% - Small File)</option>
                    <option value={0.6}>Medium (60% - Balanced)</option>
                    <option value={0.85}>High (85% - Recommended)</option>
                    <option value={1.0}>Maximum (100% - Best Quality)</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Quality Setting</label>
                  <div className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Lossless (PNG)</span>
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">DPI Resolution</label>
                <select
                  value={dpi}
                  onChange={(e) => setDpi(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  <option value={96}>96 DPI (Web Standard)</option>
                  <option value={150}>150 DPI (High Quality)</option>
                  <option value={300}>300 DPI (Maximum Print Quality)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Custom Range (e.g. 1-3, 5)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. 1-3, 5, 7-9"
                    value={rangeInput}
                    onChange={handleRangeInputChange}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleApplyRangeStr(); }}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-medium"
                  />
                  <button
                    onClick={handleApplyRangeStr}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl border border-indigo-200 transition-all shrink-0"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <input
                type="checkbox"
                id="grayImg"
                checked={grayscale}
                onChange={(e) => setGrayscale(e.target.checked)}
                className="rounded text-indigo-600 cursor-pointer"
              />
              <label htmlFor="grayImg" className="text-xs font-medium text-slate-700 cursor-pointer">
                Grayscale Output (Convert document colors to black & white)
              </label>
            </div>

            <button
              onClick={processConversion}
              disabled={isProcessing || selectedPages.length === 0}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Converting PDF Pages...</span>
                </>
              ) : (
                <>
                  <ImageIcon className="w-5 h-5" />
                  <span>
                    {selectedPages.length === 0
                      ? 'Select Pages to Convert'
                      : `Convert ${selectedPages.length} ${selectedPages.length === 1 ? 'Page' : 'Pages'} to Images`}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* PAGE SELECTOR THUMBNAILS */}
          {thumbnails.length > 0 && (
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex justify-between items-center">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Select Pages to Convert</p>
                <div className="flex gap-2">
                  <button
                    onClick={handleSelectAll}
                    className="text-xs text-indigo-600 font-bold hover:underline"
                  >
                    Select All
                  </button>
                  <span className="text-slate-300">•</span>
                  <button onClick={handleDeselectAll} className="text-xs text-slate-500 font-bold hover:underline">
                    Deselect All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {thumbnails.map((t) => {
                  const isSel = selectedPages.includes(t.pageNumber);
                  return (
                    <div
                      key={t.pageNumber}
                      onClick={() => handlePageToggle(t.pageNumber)}
                      className={`p-2.5 rounded-2xl border cursor-pointer transition-all ${
                        isSel ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-500/20' : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <img src={t.dataUrl} alt={`Page ${t.pageNumber}`} className="w-full h-32 object-contain rounded-lg border mb-2" />
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className={isSel ? 'text-indigo-700' : 'text-slate-600'}>Page {t.pageNumber}</span>
                        <input type="checkbox" checked={isSel} onChange={() => {}} className="rounded text-indigo-600 cursor-pointer" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CONVERTED IMAGES PREVIEW & DOWNLOAD */}
          {convertedImages.length > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl space-y-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
                <span className="font-bold text-emerald-800 text-base">
                  Conversion Complete! ({convertedImages.length} {convertedImages.length === 1 ? 'Image' : 'Images'})
                </span>
                {convertedImages.length > 1 ? (
                  <button
                    onClick={downloadAllZip}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Download All as ZIP
                  </button>
                ) : (
                  <button
                    onClick={() => downloadImage(convertedImages[0])}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Download {formatExt}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {convertedImages.map((img) => {
                  const imgUrl = URL.createObjectURL(img.blob);
                  return (
                    <div key={img.pageNumber} className="bg-white p-3 rounded-2xl border border-emerald-200 space-y-2 text-center">
                      <img src={imgUrl} alt={img.fileName} className="w-full h-36 object-contain rounded-lg border" />
                      <p className="text-xs font-bold text-slate-800 truncate px-1">{img.fileName}</p>
                      <button
                        onClick={() => downloadImage(img)}
                        className="w-full py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};


// ============================================================================
// 3. PDF MERGER TOOL
// ============================================================================
export const MergePdfTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [isMerging, setIsMerging] = useState<boolean>(false);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const { showToast } = useToast();

  const handleFilesSelect = (newFiles: File[]) => {
    const valid = newFiles.filter((f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf');
    if (valid.length === 0) {
      showToast('Please select valid PDF documents.', 'error');
      return;
    }
    setFiles((prev) => [...prev, ...valid]);
    setMergedBlob(null);
    showToast(`Added ${valid.length} PDF files.`, 'success');
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setMergedBlob(null);
  };

  const moveFile = (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === files.length - 1)) return;
    const updated = [...files];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    setFiles(updated);
  };

  const processMerge = async () => {
    if (files.length < 2) {
      showToast('Please add at least 2 PDF files to merge.', 'error');
      return;
    }

    setIsMerging(true);
    try {
      const mergedPdf = await PDFDocument.create();

      for (const file of files) {
        const buffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((p) => mergedPdf.addPage(p));
      }

      const mergedBytes = await mergedPdf.save();
      const blob = new Blob([mergedBytes], { type: 'application/pdf' });
      setMergedBlob(blob);

      await recordToolUsage('merge-pdf', 'PDF Merger', `${files.length} files`);
      showToast('PDF files merged successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Error merging PDF files.', 'error');
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <div className="space-y-8">
      <CommonFileUploader
        accept=".pdf,application/pdf"
        multiple
        onFilesSelected={handleFilesSelect}
        iconType="pdf"
        title="Select PDF files to Merge"
        subtitle="Combine multiple PDF documents into a single document"
      />

      {files.length > 0 && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">Selected PDFs ({files.length})</h3>
              <button onClick={() => setFiles([])} className="text-xs font-bold text-red-600 hover:underline">
                Clear All
              </button>
            </div>

            <div className="space-y-2">
              {files.map((f, idx) => (
                <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{f.name}</p>
                      <p className="text-[10px] text-slate-500">{(f.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => moveFile(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1.5 hover:bg-slate-200 rounded text-slate-600 disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => moveFile(idx, 'down')}
                      disabled={idx === files.length - 1}
                      className="p-1.5 hover:bg-slate-200 rounded text-slate-600 disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button onClick={() => removeFile(idx)} className="p-1.5 hover:bg-red-100 text-red-600 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={processMerge}
              disabled={isMerging || files.length < 2}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isMerging ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Layers className="w-5 h-5" />}
              <span>Merge {files.length} PDFs Now</span>
            </button>
          </div>

          {mergedBlob && (
            <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center space-y-4">
              <p className="font-bold text-emerald-800 text-base">Merged PDF Ready!</p>
              <button
                onClick={() => {
                  const url = URL.createObjectURL(mergedBlob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'ToolNova_Merged.pdf';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition-all inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download Merged PDF
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. PDF SPLITTER TOOL
// ============================================================================
export const SplitPdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [rangeInput, setRangeInput] = useState<string>('1-2, 3-5');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [splitBlobs, setSplitBlobs] = useState<{ name: string; blob: Blob }[]>([]);

  const { showToast } = useToast();

  const handleFileSelect = async (files: File[]) => {
    if (!files || files.length === 0) return;
    const selected = files[0];

    try {
      setFile(selected);
      setSplitBlobs([]);

      const buffer = await selected.arrayBuffer();
      const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const count = pdf.getPageCount();
      setPageCount(count);
      setRangeInput(`1-${Math.ceil(count / 2)}, ${Math.ceil(count / 2) + 1}-${count}`);
      showToast(`Loaded PDF with ${count} pages!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Error loading PDF.', 'error');
    }
  };

  const processSplit = async () => {
    if (!file) return;
    setIsProcessing(true);

    try {
      const buffer = await file.arrayBuffer();
      const srcPdf = await PDFDocument.load(buffer, { ignoreEncryption: true });

      const ranges = rangeInput.split(',').map((r) => r.trim()).filter(Boolean);
      const outputList: { name: string; blob: Blob }[] = [];

      for (let i = 0; i < ranges.length; i++) {
        const res = parsePageRanges(ranges[i], pageCount);
        if (!res.valid || res.pages.length === 0) continue;
        const pageNums = res.pages;

        const newPdf = await PDFDocument.create();
        const indices = pageNums.map((p) => p - 1);
        const copied = await newPdf.copyPages(srcPdf, indices);
        copied.forEach((p) => newPdf.addPage(p));

        const bytes = await newPdf.save();
        const blob = new Blob([bytes], { type: 'application/pdf' });
        outputList.push({
          name: `Split_Part_${i + 1}_Pages_${pageNums[0]}-${pageNums[pageNums.length - 1]}.pdf`,
          blob,
        });
      }

      setSplitBlobs(outputList);
      await recordToolUsage('split-pdf', 'PDF Splitter', file.name);
      showToast(`Split into ${outputList.length} separate PDFs!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Error splitting PDF file.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-8">
      {!file ? (
        <CommonFileUploader
          accept=".pdf,application/pdf"
          onFilesSelected={handleFileSelect}
          iconType="pdf"
          title="Choose a PDF file to Split"
          subtitle="Extract specific page ranges into separate PDF documents"
        />
      ) : (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">{file.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{pageCount} Total Pages</p>
            </div>
            <button onClick={() => setFile(null)} className="px-4 py-2 bg-slate-100 text-xs font-bold rounded-xl">
              Change File
            </button>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <h3 className="font-bold text-slate-900 text-base border-b pb-2">Split Page Ranges</h3>
            <label className="text-xs font-semibold text-slate-700 block">
              Specify page ranges separated by commas (e.g. "1-3, 4-7, 8-10"):
            </label>
            <input
              type="text"
              value={rangeInput}
              onChange={(e) => setRangeInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm"
            />

            <button
              onClick={processSplit}
              disabled={isProcessing}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              {isProcessing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Scissors className="w-5 h-5" />}
              <span>Split PDF Document</span>
            </button>
          </div>

          {splitBlobs.length > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-emerald-200 pb-2">
                <span className="font-bold text-emerald-800">Split Results ({splitBlobs.length} Parts)</span>
                <button
                  onClick={async () => {
                    const zip = await zipFiles(splitBlobs);
                    const url = URL.createObjectURL(zip);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `ToolNova_Split_${file.name}.zip`;
                    a.click();
                  }}
                  className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl"
                >
                  Download All as ZIP
                </button>
              </div>

              <div className="space-y-2">
                {splitBlobs.map((b, idx) => (
                  <div key={idx} className="bg-white p-3 rounded-xl border border-emerald-100 flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-800">{b.name}</span>
                    <button
                      onClick={() => {
                        const url = URL.createObjectURL(b.blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = b.name;
                        a.click();
                      }}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-xs font-bold rounded-lg"
                    >
                      Download
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. PDF ROTATOR TOOL
// ============================================================================
export const RotatePdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [angle, setAngle] = useState<number>(90);
  const [rotatedBlob, setRotatedBlob] = useState<Blob | null>(null);
  const { showToast } = useToast();

  const handleFileSelect = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setRotatedBlob(null);
    }
  };

  const processRotate = async () => {
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const pages = pdf.getPages();

      pages.forEach((p) => {
        const current = p.getRotation().angle;
        p.setRotation(degrees((current + angle) % 360));
      });

      const bytes = await pdf.save();
      const blob = new Blob([bytes], { type: 'application/pdf' });
      setRotatedBlob(blob);

      await recordToolUsage('rotate-pdf', 'PDF Rotator', file.name);
      showToast(`Rotated PDF by ${angle}°!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to rotate PDF.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      {!file ? (
        <CommonFileUploader
          accept=".pdf,application/pdf"
          onFilesSelected={handleFileSelect}
          iconType="pdf"
          title="Choose a PDF file to Rotate"
          subtitle="Rotate PDF pages by 90°, 180°, or 270° degrees"
        />
      ) : (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <h3 className="font-bold text-slate-900">{file.name}</h3>
            <button onClick={() => setFile(null)} className="px-4 py-2 bg-slate-100 text-xs font-bold rounded-xl">
              Change File
            </button>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <label className="text-xs font-bold text-slate-700 block">Rotation Angle:</label>
            <div className="grid grid-cols-3 gap-3">
              {[90, 180, 270].map((a) => (
                <button
                  key={a}
                  onClick={() => setAngle(a)}
                  className={`py-3 rounded-xl border font-bold text-xs ${
                    angle === a ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  {a}° Clockwise
                </button>
              ))}
            </div>

            <button
              onClick={processRotate}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl shadow-lg flex items-center justify-center gap-2"
            >
              <RotateCw className="w-5 h-5" />
              <span>Rotate PDF Pages Now</span>
            </button>
          </div>

          {rotatedBlob && (
            <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center space-y-3">
              <p className="font-bold text-emerald-800">Rotated PDF Ready!</p>
              <button
                onClick={() => {
                  const url = URL.createObjectURL(rotatedBlob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `ToolNova_Rotated_${file.name}`;
                  a.click();
                }}
                className="px-6 py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download Rotated PDF
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6. PDF TO TEXT TOOL
// ============================================================================
export const PdfToTextTool: React.FC = () => {
  const [extractedText, setExtractedText] = useState<string>('');
  const [isScannedNotice, setIsScannedNotice] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const { showToast } = useToast();

  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return;
    setIsProcessing(true);
    setIsScannedNotice(false);

    try {
      const { text, isScanned } = await extractTextFromPdf(files[0]);
      setExtractedText(text);
      setIsScannedNotice(isScanned);

      await recordToolUsage('pdf-to-text', 'PDF to Text', files[0].name);
      showToast('Extracted text from PDF!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to extract text from PDF.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-8">
      <CommonFileUploader
        accept=".pdf,application/pdf"
        onFilesSelected={handleFileSelect}
        iconType="pdf"
        title="Choose a PDF file to Extract Text"
        subtitle="Extract raw text content from PDF documents"
      />

      {isProcessing && (
        <div className="p-8 text-center space-y-3 bg-slate-50 rounded-2xl border">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-700">Extracting text from PDF...</p>
        </div>
      )}

      {isScannedNotice && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-3 text-amber-800 text-xs font-semibold">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <span>Notice: This PDF appears to contain scanned pages or images. Text extraction may require full OCR scanning.</span>
        </div>
      )}

      {extractedText && (
        <div className="space-y-4">
          <textarea
            rows={12}
            value={extractedText}
            onChange={(e) => setExtractedText(e.target.value)}
            className="w-full p-4 rounded-2xl border border-slate-300 font-mono text-sm leading-relaxed"
          />

          <div className="flex justify-end gap-3">
            <button
              onClick={() => {
                navigator.clipboard.writeText(extractedText);
                showToast('Text copied to clipboard!', 'success');
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Text
            </button>
            <button
              onClick={() => {
                const blob = new Blob([extractedText], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'ToolNova_Extracted_Text.txt';
                a.click();
              }}
              className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md"
            >
              <Download className="w-3.5 h-3.5" />
              Download TXT
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 7. IMAGES TO PDF TOOL
// ============================================================================
export const ImagesToPdfTool: React.FC = () => {
  const [images, setImages] = useState<{ file: File; previewUrl: string }[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'auto'>('a4');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const { showToast } = useToast();

  const handleFilesSelect = (files: File[]) => {
    const list = files.map((f) => ({ file: f, previewUrl: URL.createObjectURL(f) }));
    setImages((prev) => [...prev, ...list]);
    setPdfBlob(null);
  };

  const removeImg = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setPdfBlob(null);
  };

  const processCreatePdf = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);

    try {
      const pdfDoc = await PDFDocument.create();

      for (const item of images) {
        const buffer = await item.file.arrayBuffer();
        let img;
        if (item.file.type === 'image/png') {
          img = await pdfDoc.embedPng(buffer);
        } else {
          img = await pdfDoc.embedJpg(buffer);
        }

        const dims = img.scale(1);
        const page = pdfDoc.addPage(pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter);
        const { width, height } = page.getSize();

        // Fit image nicely centered
        const scale = Math.min((width - 40) / dims.width, (height - 40) / dims.height);
        const imgWidth = dims.width * scale;
        const imgHeight = dims.height * scale;

        page.drawImage(img, {
          x: (width - imgWidth) / 2,
          y: (height - imgHeight) / 2,
          width: imgWidth,
          height: imgHeight,
        });
      }

      const bytes = await pdfDoc.save();
      const blob = new Blob([bytes], { type: 'application/pdf' });
      setPdfBlob(blob);

      await recordToolUsage('jpg-to-pdf', 'Images to PDF', `${images.length} images`);
      showToast('Created PDF from images!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to create PDF from images.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-8">
      <CommonFileUploader
        accept="image/*,.jpg,.jpeg,.png,.webp"
        multiple
        onFilesSelected={handleFilesSelect}
        iconType="image"
        title="Choose Images to convert to PDF"
        subtitle="Select multiple JPG, PNG, or WEBP images"
      />

      {images.length > 0 && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-slate-900">Selected Images ({images.length})</h3>
              <button onClick={() => setImages([])} className="text-xs text-red-600 font-bold hover:underline">
                Clear All
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <div key={idx} className="bg-slate-50 p-2 rounded-xl border border-slate-200 relative text-center">
                  <img src={img.previewUrl} alt={`Img ${idx}`} className="w-full h-28 object-cover rounded-lg mb-1" />
                  <button
                    onClick={() => removeImg(idx)}
                    className="absolute top-3 right-3 bg-red-600 text-white p-1 rounded-full shadow"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <p className="text-[10px] font-bold text-slate-600 truncate">{img.file.name}</p>
                </div>
              ))}
            </div>

            <button
              onClick={processCreatePdf}
              disabled={isProcessing}
              className="w-full py-3.5 bg-indigo-600 text-white font-bold text-sm rounded-2xl shadow-lg flex items-center justify-center gap-2"
            >
              {isProcessing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
              <span>Convert Images to PDF</span>
            </button>
          </div>

          {pdfBlob && (
            <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center space-y-3">
              <p className="font-bold text-emerald-800">PDF Document Generated!</p>
              <button
                onClick={() => {
                  const url = URL.createObjectURL(pdfBlob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'ToolNova_Images_Converted.pdf';
                  a.click();
                }}
                className="px-6 py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download Created PDF
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8. PDF METADATA VIEWER TOOL
// ============================================================================
export const PdfMetadataTool: React.FC = () => {
  const [metadata, setMetadata] = useState<PdfMetadata | null>(null);
  const { showToast } = useToast();

  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return;
    try {
      const meta = await getPdfMetadata(files[0]);
      setMetadata(meta);

      await recordToolUsage('pdf-metadata-viewer', 'PDF Metadata Viewer', files[0].name);
      showToast('Extracted PDF metadata!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Error reading PDF metadata.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <CommonFileUploader
        accept=".pdf,application/pdf"
        onFilesSelected={handleFileSelect}
        iconType="pdf"
        title="Choose a PDF file to Inspect Metadata"
        subtitle="Extract detailed document metadata, title, author, dates, and version"
      />

      {metadata && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
          <h3 className="font-bold text-slate-900 text-base border-b pb-3">Document Properties</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Document Title', val: metadata.title },
              { label: 'Author', val: metadata.author },
              { label: 'Subject', val: metadata.subject },
              { label: 'Creator Tool', val: metadata.creator },
              { label: 'PDF Producer', val: metadata.producer },
              { label: 'Page Count', val: `${metadata.pageCount} Pages` },
              { label: 'File Size', val: metadata.fileSize },
              { label: 'Creation Date', val: metadata.creationDate },
              { label: 'Modification Date', val: metadata.modificationDate },
            ].map((item, idx) => (
              <div key={idx} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">{item.label}</p>
                <p className="text-sm font-bold text-slate-800 mt-0.5">{item.val}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
