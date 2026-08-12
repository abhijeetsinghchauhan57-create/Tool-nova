import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import jsPDF from 'jspdf';
import JSZip from 'jszip';

// Configure pdfjs worker URL reliably with bundler asset + fallback matching library version
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl || `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
}

export interface PdfMetadata {
  title: string;
  author: string;
  subject: string;
  creator: string;
  producer: string;
  creationDate: string;
  modificationDate: string;
  pageCount: number;
  fileSize: string;
  pdfVersion: string;
}

/**
 * Render a single loaded PDF page onto a canvas element safely
 */
export async function renderPageToCanvas(
  page: any,
  canvas: HTMLCanvasElement,
  dpi = 150,
  grayscale = false
): Promise<void> {
  const scale = dpi / 72; // 72 standard PDF points
  const initialViewport = page.getViewport({ scale });

  // Protect against mobile canvas allocation limits (max 4096px per dimension or ~16M total area)
  let finalScale = scale;
  const maxDim = Math.max(initialViewport.width, initialViewport.height);
  if (maxDim > 4096) {
    finalScale = scale * (4096 / maxDim);
  }

  const viewport = page.getViewport({ scale: finalScale });

  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D canvas context');

  await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;

  if (grayscale) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      // Standard perceptual luminance formula for true grayscale conversion
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      data[i] = gray;
      data[i + 1] = gray;
      data[i + 2] = gray;
    }
    ctx.putImageData(imageData, 0, 0);
  }
}

/**
 * Render a specific page of a PDF file to an HTML Canvas
 */
export async function renderPdfPageToCanvas(
  pdfBuffer: ArrayBuffer,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  dpi = 150,
  grayscale = false
): Promise<void> {
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(pdfBuffer.slice(0)) });
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageNumber);
  await renderPageToCanvas(page, canvas, dpi, grayscale);
}

/**
 * Extract thumbnails for all pages of a PDF (up to maxPages)
 */
export async function generatePdfThumbnails(
  file: File,
  maxPages = 20
): Promise<{ pageNumber: number; dataUrl: string }[]> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;

  const thumbnails: { pageNumber: number; dataUrl: string }[] = [];
  const limit = Math.min(pageCount, maxPages);

  for (let i = 1; i <= limit; i++) {
    const page = await pdf.getPage(i);
    const canvas = document.createElement('canvas');
    await renderPageToCanvas(page, canvas, 72, false);
    thumbnails.push({
      pageNumber: i,
      dataUrl: canvas.toDataURL('image/jpeg', 0.8),
    });
  }

  return thumbnails;
}

/**
 * Extract raw text from PDF file and check if scanned
 */
export async function extractTextFromPdf(file: File): Promise<{ text: string; isScanned: boolean }> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
  const pdf = await loadingTask.promise;

  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item: any) => item.str).join(' ');
    fullText += `--- Page ${i} ---\n${pageText}\n\n`;
  }

  const cleanText = fullText.replace(/--- Page \d+ ---\n\n/g, '').trim();
  const isScanned = cleanText.length < 10 && pdf.numPages > 0;

  return { text: fullText.trim(), isScanned };
}

/**
 * Extract PDF metadata properties
 */
export async function getPdfMetadata(file: File): Promise<PdfMetadata> {
  const buffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });

  const title = pdfDoc.getTitle() || 'Not available';
  const author = pdfDoc.getAuthor() || 'Not available';
  const subject = pdfDoc.getSubject() || 'Not available';
  const creator = pdfDoc.getCreator() || 'Not available';
  const producer = pdfDoc.getProducer() || 'Not available';
  const creationDate = pdfDoc.getCreationDate() ? pdfDoc.getCreationDate()!.toLocaleString() : 'Not available';
  const modificationDate = pdfDoc.getModificationDate() ? pdfDoc.getModificationDate()!.toLocaleString() : 'Not available';
  const pageCount = pdfDoc.getPageCount();
  const fileSize = (file.size / (1024 * 1024)).toFixed(2) + ' MB';

  return {
    title,
    author,
    subject,
    creator,
    producer,
    creationDate,
    modificationDate,
    pageCount,
    fileSize,
    pdfVersion: '1.7',
  };
}

/**
 * Parse page range string e.g., "1-3, 5, 8-10" into 1-based page numbers array with strict validation
 */
export function parsePageRanges(
  rangeStr: string,
  totalPages: number
): { valid: boolean; pages: number[]; error?: string } {
  const trimmedInput = rangeStr.trim();
  if (!trimmedInput) {
    return { valid: false, pages: [], error: 'Please enter a page range (e.g. 1-3, 5, 7-9).' };
  }

  const selected = new Set<number>();
  const parts = trimmedInput.split(',');

  for (const part of parts) {
    const item = part.trim();
    if (!item) continue;

    if (item.includes('-')) {
      const rangeParts = item.split('-');
      if (rangeParts.length !== 2) {
        return { valid: false, pages: [], error: 'Invalid page range format. Example: 1-3,5,7-9' };
      }
      const start = parseInt(rangeParts[0].trim(), 10);
      const end = parseInt(rangeParts[1].trim(), 10);
      if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
        return { valid: false, pages: [], error: 'Invalid page range format. Example: 1-3,5,7-9' };
      }
      if (start > totalPages) {
        return { valid: false, pages: [], error: `Page ${start} exceeds total pages (${totalPages}).` };
      }
      const maxEnd = Math.min(totalPages, end);
      for (let p = start; p <= maxEnd; p++) {
        selected.add(p);
      }
    } else {
      const pageNum = parseInt(item, 10);
      if (isNaN(pageNum) || pageNum < 1) {
        return { valid: false, pages: [], error: 'Invalid page range format. Example: 1-3,5,7-9' };
      }
      if (pageNum > totalPages) {
        return { valid: false, pages: [], error: `Page ${pageNum} exceeds total pages (${totalPages}).` };
      }
      selected.add(pageNum);
    }
  }

  const pages = Array.from(selected).sort((a, b) => a - b);
  if (pages.length === 0) {
    return { valid: false, pages: [], error: 'Invalid page range format. Example: 1-3,5,7-9' };
  }

  return { valid: true, pages };
}

/**
 * Format page numbers array into readable range string e.g., [1,2,3,5,7,8,9] -> "1-3, 5, 7-9"
 */
export function formatPageRanges(pages: number[]): string {
  if (!pages || pages.length === 0) return '';
  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let end = start;

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push(start === end ? `${start}` : `${start}-${end}`);
      start = sorted[i];
      end = start;
    }
  }
  ranges.push(start === end ? `${start}` : `${start}-${end}`);
  return ranges.join(', ');
}

/**
 * Convert PDF pages to high quality images (JPG, PNG, WEBP)
 */
export async function convertPdfPagesToImages(
  file: File,
  pageNumbers: number[],
  format: 'image/jpeg' | 'image/png' | 'image/webp',
  quality: number,
  dpi: number,
  grayscale: boolean
): Promise<{ pageNumber: number; blob: Blob; fileName: string }[]> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
  const pdf = await loadingTask.promise;

  const results: { pageNumber: number; blob: Blob; fileName: string }[] = [];
  const baseName = file.name.replace(/\.[^/.]+$/, '');
  const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';

  for (const pageNum of pageNumbers) {
    if (pageNum < 1 || pageNum > pdf.numPages) continue;

    const page = await pdf.getPage(pageNum);
    const canvas = document.createElement('canvas');
    await renderPageToCanvas(page, canvas, dpi, grayscale);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b && b.size > 0) {
            resolve(b);
          } else {
            reject(new Error(`Failed to generate ${ext.toUpperCase()} image for page ${pageNum}.`));
          }
        },
        format,
        format === 'image/png' ? undefined : quality
      );
    });

    results.push({
      pageNumber: pageNum,
      blob,
      fileName: `${baseName}_Page_${pageNum}.${ext}`,
    });
  }

  if (results.length === 0) {
    throw new Error('No pages were converted.');
  }

  return results;
}

/**
 * Zip multiple files into a single ZIP Blob
 */
export async function zipFiles(files: { name: string; blob: Blob }[]): Promise<Blob> {
  const zip = new JSZip();
  files.forEach((f) => zip.file(f.name, f.blob));
  return await zip.generateAsync({ type: 'blob' });
}

export interface CompressOptions {
  level: 'max_quality' | 'high_quality' | 'balanced' | 'strong' | 'max_compress' | 'custom';
  customQuality?: number; // 10 to 90
  dpi?: number; // 72 to 200
  grayscale?: boolean;
  removeMetadata?: boolean;
  targetMb?: number;
  onProgress?: (progress: { current: number; total: number; message: string }) => void;
}

export interface CompressResult {
  blob: Blob;
  size: number;
  originalSize: number;
  savedSize: number;
  reductionPercent: number;
  isReduced: boolean;
  message?: string;
}

/**
 * Compress PDF document by performing real image recompression, stream optimization,
 * metadata stripping, and resolution scaling.
 */
export async function compressPdfFile(
  file: File,
  options: CompressOptions
): Promise<CompressResult> {
  const originalSize = file.size;
  const buffer = await file.arrayBuffer();

  // Determine Quality & DPI based on compression level
  let quality = 0.65;
  let dpi = 130;

  if (options.level === 'max_quality') {
    quality = 0.85;
    dpi = 175;
  } else if (options.level === 'high_quality') {
    quality = 0.75;
    dpi = 145;
  } else if (options.level === 'balanced') {
    quality = 0.60;
    dpi = 120;
  } else if (options.level === 'strong') {
    quality = 0.42;
    dpi = 96;
  } else if (options.level === 'max_compress') {
    quality = 0.28;
    dpi = 72;
  } else if (options.level === 'custom') {
    quality = (options.customQuality ?? 60) / 100;
    dpi = options.dpi ?? 120;
  }

  // Adjust parameters if target MB is requested
  if (options.targetMb && options.targetMb > 0) {
    const targetBytes = options.targetMb * 1024 * 1024;
    const ratio = targetBytes / originalSize;
    if (ratio < 0.25) {
      quality = 0.25;
      dpi = 72;
    } else if (ratio < 0.45) {
      quality = 0.40;
      dpi = 90;
    } else if (ratio < 0.65) {
      quality = 0.55;
      dpi = 110;
    } else {
      quality = 0.75;
      dpi = 140;
    }
  }

  // 1. Try structural optimization with pdf-lib first
  let pdfLibBlob: Blob | null = null;
  try {
    const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    if (options.removeMetadata) {
      pdfDoc.setTitle('');
      pdfDoc.setAuthor('');
      pdfDoc.setSubject('');
      pdfDoc.setKeywords([]);
      pdfDoc.setProducer('ToolNova PDF Compressor');
    }
    const pdfLibBytes = await pdfDoc.save({ useObjectStreams: true });
    pdfLibBlob = new Blob([pdfLibBytes], { type: 'application/pdf' });
  } catch (err) {
    console.warn('pdf-lib stream optimization skipped:', err);
  }

  // 2. Perform page rendering and JPEG image downsampling
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;

  const renderAndBuildPdf = async (reqQuality: number, reqDpi: number): Promise<Blob> => {
    let pdfWriter: jsPDF | null = null;

    for (let i = 1; i <= pageCount; i++) {
      options.onProgress?.({
        current: i,
        total: pageCount,
        message: `Compressing page ${i} of ${pageCount}...`,
      });

      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.0 });
      const widthPt = viewport.width;
      const heightPt = viewport.height;

      const canvas = document.createElement('canvas');
      await renderPageToCanvas(page, canvas, reqDpi, options.grayscale ?? false);

      const jpegDataUrl = canvas.toDataURL('image/jpeg', reqQuality);

      const orientation = widthPt > heightPt ? 'landscape' : 'portrait';

      if (!pdfWriter) {
        pdfWriter = new jsPDF({
          orientation,
          unit: 'pt',
          format: [widthPt, heightPt],
          compress: true,
        });
      } else {
        pdfWriter.addPage([widthPt, heightPt], orientation);
      }

      pdfWriter.addImage(
        jpegDataUrl,
        'JPEG',
        0,
        0,
        widthPt,
        heightPt,
        undefined,
        'FAST'
      );

      // Clean up canvas
      canvas.width = 0;
      canvas.height = 0;
    }

    if (!pdfWriter) {
      throw new Error('Failed to create compressed PDF.');
    }

    return pdfWriter.output('blob');
  };

  let rasterBlob = await renderAndBuildPdf(quality, dpi);

  // Iterative target size adjustment if specified
  if (options.targetMb && options.targetMb > 0) {
    const targetBytes = options.targetMb * 1024 * 1024;
    if (rasterBlob.size > targetBytes && quality > 0.2) {
      options.onProgress?.({
        current: pageCount,
        total: pageCount,
        message: 'Optimizing further to meet target file size...',
      });
      const adjustedQuality = Math.max(0.18, quality * (targetBytes / rasterBlob.size));
      const adjustedDpi = Math.max(72, Math.round(dpi * Math.sqrt(targetBytes / rasterBlob.size)));
      const pass2Blob = await renderAndBuildPdf(adjustedQuality, adjustedDpi);
      if (pass2Blob.size < rasterBlob.size) {
        rasterBlob = pass2Blob;
      }
    }
  }

  // Determine best final blob:
  // If pdfLibBlob is smaller than original AND smaller than rasterBlob, use pdfLibBlob.
  // Otherwise use rasterBlob.
  let finalBlob: Blob = rasterBlob;
  if (pdfLibBlob && pdfLibBlob.size < originalSize && pdfLibBlob.size < rasterBlob.size) {
    finalBlob = pdfLibBlob;
  }

  if (!finalBlob || finalBlob.size === 0) {
    throw new Error('Failed to generate compressed PDF.');
  }

  const finalSize = finalBlob.size;
  const savedSize = Math.max(0, originalSize - finalSize);
  const reductionPercent = originalSize > 0 ? parseFloat((((originalSize - finalSize) / originalSize) * 100).toFixed(1)) : 0;
  const isReduced = finalSize < originalSize;

  let message: string | undefined = undefined;
  if (!isReduced) {
    message = 'This PDF is already highly optimized. Further compression could not reduce its file size without lowering resolution.';
  }

  return {
    blob: finalBlob,
    size: finalSize,
    originalSize,
    savedSize,
    reductionPercent: Math.max(0, reductionPercent),
    isReduced,
    message,
  };
}
