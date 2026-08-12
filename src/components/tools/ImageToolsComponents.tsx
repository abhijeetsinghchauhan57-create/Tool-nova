import React, { useState, useRef } from 'react';
import { Download, Trash2, RefreshCw, Sliders, Crop, Minimize, Maximize2, RotateCcw, UserCheck, Grid, Zap, ArrowRightLeft, FlipHorizontal, FlipVertical } from 'lucide-react';
import { useToast } from '../Toast';
import { recordToolUsage } from '../../lib/supabase';

// ============================================================================
// 1. IMAGE COMPRESSOR TOOL
// ============================================================================
export const ImageCompressorTool: React.FC = () => {
  const [images, setImages] = useState<
    { id: string; file: File; originalSize: number; compressedBlob: Blob | null; compressedUrl: string | null; quality: number; format: string }[]
  >([]);
  const [globalQuality, setGlobalQuality] = useState<number>(80);
  const [globalFormat, setGlobalFormat] = useState<string>('image/jpeg');
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const files = Array.from(e.target.files) as File[];
    const selected = files.filter((f) => f.type.startsWith('image/'));
    if (!selected.length) {
      showToast('Please select valid image files.', 'error');
      return;
    }

    const items = selected.map((file) => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      originalSize: file.size,
      compressedBlob: null,
      compressedUrl: null,
      quality: globalQuality,
      format: globalFormat,
    }));

    setImages((prev) => [...prev, ...items]);
    showToast(`Added ${selected.length} image(s).`, 'success');
  };

  const compressImage = async (file: File, quality: number, mimeType: string): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject('No canvas context');

        if (mimeType === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        ctx.drawImage(img, 0, 0);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject('Compression failed');
          },
          mimeType,
          quality / 100
        );
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  const processBatchCompress = async () => {
    if (!images.length) return;
    setIsCompressing(true);
    try {
      const updated = [...images];
      for (let i = 0; i < updated.length; i++) {
        const blob = await compressImage(updated[i].file, globalQuality, globalFormat);
        const url = URL.createObjectURL(blob);
        updated[i].compressedBlob = blob;
        updated[i].compressedUrl = url;
        updated[i].quality = globalQuality;
        updated[i].format = globalFormat;
      }
      setImages(updated);
      await recordToolUsage('image-compressor', 'Image Compressor', `${images.length} images batch`);
      showToast('Images compressed successfully!', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('Image compression failed.', 'error');
    } finally {
      setIsCompressing(false);
    }
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  return (
    <div className="space-y-6">
      <div
        className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
        onClick={() => fileInputRef.current?.click()}
      >
        <input type="file" ref={fileInputRef} onChange={handleFileSelect} multiple accept="image/*" className="hidden" />
        <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Minimize className="w-8 h-8" />
        </div>
        <p className="text-base font-semibold text-slate-800">Select Images to Compress</p>
        <p className="text-sm text-slate-500 mt-1">Supports JPG, PNG, WebP up to 90% size reduction</p>
      </div>

      {images.length > 0 && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <div className="w-48">
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Compression Quality</span>
                  <span className="text-indigo-600">{globalQuality}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="95"
                  value={globalQuality}
                  onChange={(e) => setGlobalQuality(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Output Format</label>
                <select
                  value={globalFormat}
                  onChange={(e) => setGlobalFormat(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm bg-white font-medium"
                >
                  <option value="image/jpeg">JPG / JPEG</option>
                  <option value="image/png">PNG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </div>
            </div>

            <button
              onClick={processBatchCompress}
              disabled={isCompressing}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isCompressing ? 'animate-spin' : ''}`} />
              {isCompressing ? 'Compressing...' : 'Compress All Images'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {images.map((item) => {
              const origMB = (item.originalSize / (1024 * 1024)).toFixed(2);
              const compMB = item.compressedBlob
                ? (item.compressedBlob.size / (1024 * 1024)).toFixed(2)
                : null;
              const reduction = item.compressedBlob
                ? Math.max(0, Math.round(((item.originalSize - item.compressedBlob.size) / item.originalSize) * 100))
                : 0;

              return (
                <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="truncate">
                      <p className="text-sm font-semibold text-slate-800 truncate">{item.file.name}</p>
                      <p className="text-xs text-slate-500">Original: {origMB} MB</p>
                    </div>
                    <button onClick={() => removeImage(item.id)} className="text-slate-400 hover:text-red-600 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.compressedUrl && (
                    <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg flex items-center justify-between mb-3">
                      <div>
                        <p className="text-xs text-emerald-800 font-semibold">New Size: {compMB} MB</p>
                        <p className="text-xs text-emerald-600 font-bold">{reduction}% Saved</p>
                      </div>
                      <a
                        href={item.compressedUrl}
                        download={`Compressed_${item.file.name}`}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1 shadow-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. IMAGE RESIZER TOOL
// ============================================================================
export const ImageResizerTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [origDimensions, setOrigDimensions] = useState<{ w: number; h: number } | null>(null);
  const [width, setWidth] = useState<number>(800);
  const [height, setHeight] = useState<number>(600);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const selected = e.target.files[0];
    if (!selected.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }

    const img = new Image();
    img.onload = () => {
      setOrigDimensions({ w: img.width, h: img.height });
      setWidth(img.width);
      setHeight(img.height);
      setFile(selected);
      showToast('Image loaded for resizing.', 'success');
    };
    img.src = URL.createObjectURL(selected);
  };

  const handleWidthChange = (newW: number) => {
    setWidth(newW);
    if (lockAspect && origDimensions) {
      const ratio = origDimensions.h / origDimensions.w;
      setHeight(Math.round(newW * ratio));
    }
  };

  const handleHeightChange = (newH: number) => {
    setHeight(newH);
    if (lockAspect && origDimensions) {
      const ratio = origDimensions.w / origDimensions.h;
      setWidth(Math.round(newH * ratio));
    }
  };

  const processResize = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((resolve) => (img.onload = resolve));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Resized_${width}x${height}_${file.name}`;
        link.click();

        await recordToolUsage('image-resizer', 'Image Resizer', file.name);
        showToast('Resized image downloaded!', 'success');
      }, file.type);
    } catch (err) {
      showToast('Failed to resize image.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Maximize2 className="w-8 h-8" />
          </div>
          <p className="text-base font-semibold text-slate-800">Select Image to Resize</p>
          <p className="text-sm text-slate-500 mt-1">Specify custom width and height dimensions in pixels</p>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <p className="font-semibold text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">
                Original Resolution: {origDimensions?.w} x {origDimensions?.h} px
              </p>
            </div>
            <button onClick={() => setFile(null)} className="text-xs text-red-600 font-bold hover:underline">
              Choose Another
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Width (px)</label>
              <input
                type="number"
                value={width}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 font-semibold text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Height (px)</label>
              <input
                type="number"
                value={height}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 font-semibold text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="aspect"
              checked={lockAspect}
              onChange={(e) => setLockAspect(e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500"
            />
            <label htmlFor="aspect" className="text-sm font-medium text-slate-700">
              Lock Aspect Ratio
            </label>
          </div>

          <button
            onClick={processResize}
            disabled={isProcessing}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            {isProcessing ? 'Resizing...' : 'Download Resized Image'}
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. JPG TO PNG CONVERTER TOOL
// ============================================================================
export const JpgToPngTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [convertedUrl, setConvertedUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const selected = e.target.files[0];
    if (!selected.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }
    setFile(selected);
    setConvertedUrl(null);
  };

  const processConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((res) => (img.onload = res));

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0);
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setConvertedUrl(url);
        await recordToolUsage('jpg-to-png', 'JPG to PNG', file.name);
        showToast('Converted JPG to PNG successfully!', 'success');
      }, 'image/png');
    } catch (err) {
      showToast('Failed to convert image.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/jpeg,image/jpg" className="hidden" />
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ArrowRightLeft className="w-8 h-8" />
          </div>
          <p className="text-base font-semibold text-slate-800">Select JPG / JPEG Image to Convert to PNG</p>
          <p className="text-sm text-slate-500 mt-1">Converts photo format cleanly with lossless PNG compression</p>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <p className="font-bold text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
            <button onClick={() => { setFile(null); setConvertedUrl(null); }} className="text-xs text-red-600 font-bold hover:underline">
              Choose Another
            </button>
          </div>

          <button
            onClick={processConvert}
            disabled={isProcessing}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} />
            {isProcessing ? 'Converting to PNG...' : 'Convert JPG to PNG'}
          </button>

          {convertedUrl && (
            <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center space-y-3">
              <p className="font-bold text-emerald-800">PNG Image Ready!</p>
              <a
                href={convertedUrl}
                download={`${file.name.replace(/\.[^/.]+$/, '')}.png`}
                className="px-6 py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download PNG File
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. PNG TO JPG CONVERTER TOOL
// ============================================================================
export const PngToJpgTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [isProcessing, setIsProcessing] = useState(false);
  const [convertedUrl, setConvertedUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const selected = e.target.files[0];
    if (!selected.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }
    setFile(selected);
    setConvertedUrl(null);
  };

  const processConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((res) => (img.onload = res));

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);

      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setConvertedUrl(url);
        await recordToolUsage('png-to-jpg', 'PNG to JPG', file.name);
        showToast('Converted PNG to JPG successfully!', 'success');
      }, 'image/jpeg', 0.92);
    } catch (err) {
      showToast('Failed to convert image.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/png" className="hidden" />
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ArrowRightLeft className="w-8 h-8" />
          </div>
          <p className="text-base font-semibold text-slate-800">Select PNG Image to Convert to JPG</p>
          <p className="text-sm text-slate-500 mt-1">Fills transparent areas with custom background color</p>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <p className="font-bold text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
            <button onClick={() => { setFile(null); setConvertedUrl(null); }} className="text-xs text-red-600 font-bold hover:underline">
              Choose Another
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-2">Background Fill Color for Transparency</label>
            <div className="flex items-center gap-3">
              {['#FFFFFF', '#000000', '#F8FAFC', '#FEF2F2'].map((c) => (
                <button
                  key={c}
                  onClick={() => setBgColor(c)}
                  className={`w-9 h-9 rounded-xl border-2 transition-all ${
                    bgColor === c ? 'border-indigo-600 scale-105' : 'border-slate-200'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-9 h-9 rounded-xl border cursor-pointer"
              />
            </div>
          </div>

          <button
            onClick={processConvert}
            disabled={isProcessing}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} />
            {isProcessing ? 'Converting to JPG...' : 'Convert PNG to JPG'}
          </button>

          {convertedUrl && (
            <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center space-y-3">
              <p className="font-bold text-emerald-800">JPG Image Ready!</p>
              <a
                href={convertedUrl}
                download={`${file.name.replace(/\.[^/.]+$/, '')}.jpg`}
                className="px-6 py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download JPG File
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. WEBP CONVERTER TOOL
// ============================================================================
export const WebpConverterTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [targetFormat, setTargetFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [quality, setQuality] = useState<number>(85);
  const [isProcessing, setIsProcessing] = useState(false);
  const [convertedUrl, setConvertedUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const selected = e.target.files[0];
    if (!selected.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }
    setFile(selected);
    setConvertedUrl(null);
  };

  const processConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((res) => (img.onload = res));

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (targetFormat === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);

      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setConvertedUrl(url);
        await recordToolUsage('webp-converter', 'WebP Converter', file.name);
        showToast('Converted WebP image successfully!', 'success');
      }, targetFormat, quality / 100);
    } catch (err) {
      showToast('Failed to convert WebP image.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const getExt = () => {
    if (targetFormat === 'image/webp') return 'webp';
    if (targetFormat === 'image/jpeg') return 'jpg';
    return 'png';
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Zap className="w-8 h-8" />
          </div>
          <p className="text-base font-semibold text-slate-800">Select Image to Convert to/from WebP</p>
          <p className="text-sm text-slate-500 mt-1">Convert PNG or JPG to WebP or WebP to PNG / JPG</p>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <p className="font-bold text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
            <button onClick={() => { setFile(null); setConvertedUrl(null); }} className="text-xs text-red-600 font-bold hover:underline">
              Choose Another
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Target Format</label>
              <select
                value={targetFormat}
                onChange={(e) => setTargetFormat(e.target.value as any)}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 font-semibold text-sm"
              >
                <option value="image/webp">WebP (Modern Web Format)</option>
                <option value="image/jpeg">JPG / JPEG</option>
                <option value="image/png">PNG</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Quality</span>
                <span className="text-indigo-600">{quality}%</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-indigo-600 mt-2"
              />
            </div>
          </div>

          <button
            onClick={processConvert}
            disabled={isProcessing}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} />
            {isProcessing ? 'Converting...' : `Convert to ${getExt().toUpperCase()}`}
          </button>

          {convertedUrl && (
            <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center space-y-3">
              <p className="font-bold text-emerald-800">Converted Image Ready!</p>
              <a
                href={convertedUrl}
                download={`${file.name.replace(/\.[^/.]+$/, '')}.${getExt()}`}
                className="px-6 py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download {getExt().toUpperCase()} File
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6. IMAGE CROPPER TOOL
// ============================================================================
export const ImageCropperTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [aspect, setAspect] = useState<'free' | '1:1' | '16:9' | '4:3' | 'circle'>('1:1');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const selected = e.target.files[0];
    if (!selected.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }
    setFile(selected);
    setImgSrc(URL.createObjectURL(selected));
  };

  const processCrop = async () => {
    if (!file || !imgSrc) return;
    setIsProcessing(true);
    try {
      const img = new Image();
      img.src = imgSrc;
      await new Promise((res) => (img.onload = res));

      let cropW = img.width;
      let cropH = img.height;
      let startX = 0;
      let startY = 0;

      if (aspect === '1:1' || aspect === 'circle') {
        const side = Math.min(img.width, img.height);
        cropW = side;
        cropH = side;
        startX = (img.width - side) / 2;
        startY = (img.height - side) / 2;
      } else if (aspect === '16:9') {
        if (img.width / img.height > 16 / 9) {
          cropH = img.height;
          cropW = img.height * (16 / 9);
        } else {
          cropW = img.width;
          cropH = img.width * (9 / 16);
        }
        startX = (img.width - cropW) / 2;
        startY = (img.height - cropH) / 2;
      } else if (aspect === '4:3') {
        if (img.width / img.height > 4 / 3) {
          cropH = img.height;
          cropW = img.height * (4 / 3);
        } else {
          cropW = img.width;
          cropH = img.width * (3 / 4);
        }
        startX = (img.width - cropW) / 2;
        startY = (img.height - cropH) / 2;
      }

      const canvas = document.createElement('canvas');
      canvas.width = cropW;
      canvas.height = cropH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (aspect === 'circle') {
        ctx.beginPath();
        ctx.arc(cropW / 2, cropH / 2, cropW / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
      }

      ctx.drawImage(img, startX, startY, cropW, cropH, 0, 0, cropW, cropH);

      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Cropped_${aspect}_${file.name}`;
        link.click();

        await recordToolUsage('image-cropper', 'Image Cropper', file.name);
        showToast('Cropped image downloaded!', 'success');
      }, 'image/png');
    } catch (err) {
      showToast('Failed to crop image.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Crop className="w-8 h-8" />
          </div>
          <p className="text-base font-semibold text-slate-800">Select Image to Crop</p>
          <p className="text-sm text-slate-500 mt-1">Crop to 1:1, 16:9, 4:3, or circular avatar crop</p>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <p className="font-bold text-slate-800">{file.name}</p>
            <button onClick={() => { setFile(null); setImgSrc(null); }} className="text-xs text-red-600 font-bold hover:underline">
              Choose Another
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-2">Select Preset Aspect Ratio</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { id: '1:1', label: '1:1 Square' },
                { id: '16:9', label: '16:9 Widescreen' },
                { id: '4:3', label: '4:3 Standard' },
                { id: 'circle', label: 'Circular Avatar' },
                { id: 'free', label: 'Full Original' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setAspect(item.id as any)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                    aspect === item.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {imgSrc && (
            <div className="bg-slate-900 p-4 rounded-2xl flex items-center justify-center max-h-80 overflow-hidden">
              <img src={imgSrc} alt="Preview" className={`max-h-72 object-contain ${aspect === 'circle' ? 'rounded-full' : 'rounded-lg'}`} />
            </div>
          )}

          <button
            onClick={processCrop}
            disabled={isProcessing}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            <Crop className="w-4 h-4" />
            {isProcessing ? 'Cropping...' : 'Crop & Download Image'}
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 7. IMAGE ROTATOR TOOL
// ============================================================================
export const ImageRotatorTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const selected = e.target.files[0];
    if (!selected.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }
    setFile(selected);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
  };

  const processRotateFlip = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((res) => (img.onload = res));

      const canvas = document.createElement('canvas');
      const rad = (rotation * Math.PI) / 180;
      const is90 = Math.abs(rotation % 180) === 90;

      canvas.width = is90 ? img.height : img.width;
      canvas.height = is90 ? img.width : img.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(rad);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);

      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Rotated_${file.name}`;
        link.click();

        await recordToolUsage('image-rotator', 'Image Rotator', file.name);
        showToast('Rotated image downloaded!', 'success');
      }, file.type);
    } catch (err) {
      showToast('Failed to rotate image.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <RotateCcw className="w-8 h-8" />
          </div>
          <p className="text-base font-semibold text-slate-800">Select Image to Rotate & Flip</p>
          <p className="text-sm text-slate-500 mt-1">Rotate 90°, 180°, 270° or mirror horizontally/vertically</p>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <p className="font-bold text-slate-800">{file.name}</p>
            <button onClick={() => setFile(null)} className="text-xs text-red-600 font-bold hover:underline">
              Choose Another
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 text-slate-700"
            >
              <RotateCcw className="w-4 h-4 transform rotate-90" />
              +90° Rotate
            </button>
            <button
              onClick={() => setRotation((r) => (r + 180) % 360)}
              className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 text-slate-700"
            >
              <RotateCcw className="w-4 h-4 transform rotate-180" />
              180° Flip
            </button>
            <button
              onClick={() => setFlipH((f) => !f)}
              className={`p-3 border rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                flipH ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <FlipHorizontal className="w-4 h-4" />
              Flip Horizontal
            </button>
            <button
              onClick={() => setFlipV((f) => !f)}
              className={`p-3 border rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                flipV ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <FlipVertical className="w-4 h-4" />
              Flip Vertical
            </button>
          </div>

          <div className="bg-slate-900 p-6 rounded-2xl flex items-center justify-center">
            <img
              src={URL.createObjectURL(file)}
              alt="Preview"
              className="max-h-64 object-contain transition-transform duration-300"
              style={{
                transform: `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
              }}
            />
          </div>

          <button
            onClick={processRotateFlip}
            disabled={isProcessing}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            {isProcessing ? 'Processing...' : 'Download Rotated & Flipped Image'}
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8. IMAGE QUALITY OPTIMIZER TOOL
// ============================================================================
export const ImageQualityOptimizerTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturation, setSaturation] = useState<number>(100);
  const [grayscale, setGrayscale] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const selected = e.target.files[0];
    if (!selected.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }
    setFile(selected);
  };

  const processOptimize = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((res) => (img.onload = res));

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%)`;
      ctx.drawImage(img, 0, 0);

      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Enhanced_${file.name}`;
        link.click();

        await recordToolUsage('image-quality-optimizer', 'Image Quality Optimizer', file.name);
        showToast('Enhanced image downloaded!', 'success');
      }, file.type);
    } catch (err) {
      showToast('Failed to enhance image.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetFilters = () => {
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setGrayscale(0);
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Sliders className="w-8 h-8" />
          </div>
          <p className="text-base font-semibold text-slate-800">Select Image to Enhance & Tune</p>
          <p className="text-sm text-slate-500 mt-1">Adjust brightness, contrast, color saturation, and grayscale filter</p>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <p className="font-bold text-slate-800">{file.name}</p>
            <div className="flex gap-3">
              <button onClick={resetFilters} className="text-xs text-indigo-600 font-bold hover:underline">
                Reset Filters
              </button>
              <button onClick={() => setFile(null)} className="text-xs text-red-600 font-bold hover:underline">
                Choose Another
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Brightness</span>
                <span>{brightness}%</span>
              </div>
              <input type="range" min="0" max="200" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Contrast</span>
                <span>{contrast}%</span>
              </div>
              <input type="range" min="0" max="200" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Saturation</span>
                <span>{saturation}%</span>
              </div>
              <input type="range" min="0" max="200" value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Grayscale</span>
                <span>{grayscale}%</span>
              </div>
              <input type="range" min="0" max="100" value={grayscale} onChange={(e) => setGrayscale(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>
          </div>

          <div className="bg-slate-900 p-6 rounded-2xl flex items-center justify-center">
            <img
              src={URL.createObjectURL(file)}
              alt="Preview"
              className="max-h-64 object-contain rounded-lg"
              style={{
                filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%)`,
              }}
            />
          </div>

          <button
            onClick={processOptimize}
            disabled={isProcessing}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            {isProcessing ? 'Processing...' : 'Download Enhanced Image'}
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 9. PASSPORT PHOTO MAKER TOOL
// ============================================================================
export const PassportPhotoMakerTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preset, setPreset] = useState<'us' | 'uk' | 'in'>('us');
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    setFile(e.target.files[0]);
    showToast('Image loaded for passport layout.', 'success');
  };

  const processPassport = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((res) => (img.onload = res));

      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 1800;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const photoW = preset === 'us' ? 500 : 450;
      const photoH = preset === 'us' ? 500 : 550;

      const cols = 2;
      const rows = 3;
      const startX = (canvas.width - cols * photoW - 100) / 2;
      const startY = (canvas.height - rows * photoH - 150) / 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * (photoW + 50);
          const y = startY + r * (photoH + 50);

          ctx.fillStyle = bgColor;
          ctx.fillRect(x, y, photoW, photoH);
          ctx.drawImage(img, x + 20, y + 20, photoW - 40, photoH - 40);

          ctx.strokeStyle = '#CCCCCC';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, photoW, photoH);
        }
      }

      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Passport_Photos_${preset.toUpperCase()}.png`;
        link.click();

        await recordToolUsage('passport-photo-maker', 'Passport Photo Maker', file.name);
        showToast('Passport photo print sheet generated!', 'success');
      });
    } catch (err) {
      showToast('Failed to create passport photos.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <div
          className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <UserCheck className="w-8 h-8" />
          </div>
          <p className="text-base font-semibold text-slate-800">Upload Photo for Passport / Visa</p>
          <p className="text-sm text-slate-500 mt-1">Generates printable 6-photo sheet for US, UK, EU & India</p>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-2">Preset Country Standard</label>
              <select
                value={preset}
                onChange={(e) => setPreset(e.target.value as any)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-medium text-sm"
              >
                <option value="us">United States / US Visa (2 x 2 inch)</option>
                <option value="uk">United Kingdom / EU (35 x 45 mm)</option>
                <option value="in">India Passport / OCI (3.5 x 4.5 cm)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-2">Background Color</label>
              <div className="flex gap-3">
                {['#FFFFFF', '#F0F4F8', '#E2E8F0', '#DCEEFE'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setBgColor(c)}
                    className={`w-10 h-10 rounded-xl border-2 transition-all ${
                      bgColor === c ? 'border-indigo-600 scale-105' : 'border-slate-200'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={processPassport}
            disabled={isProcessing}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            {isProcessing ? 'Generating Sheet...' : 'Download Printable Passport Photo Sheet'}
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 10. IMAGE DIMENSION CHECKER TOOL
// ============================================================================
export const ImageDimensionCheckerTool: React.FC = () => {
  const [details, setDetails] = useState<{
    fileName: string;
    fileSize: string;
    mimeType: string;
    width: number;
    height: number;
    aspectRatio: string;
    megapixels: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const file = e.target.files[0];
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }

    const img = new Image();
    img.onload = () => {
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      const divisor = gcd(img.width, img.height);
      const aspect = `${img.width / divisor}:${img.height / divisor}`;
      const mp = ((img.width * img.height) / 1000000).toFixed(2);
      const mb = (file.size / (1024 * 1024)).toFixed(2);

      setDetails({
        fileName: file.name,
        fileSize: `${mb} MB (${file.size.toLocaleString()} bytes)`,
        mimeType: file.type,
        width: img.width,
        height: img.height,
        aspectRatio: aspect,
        megapixels: `${mp} MP`,
      });

      recordToolUsage('image-dimension-checker', 'Image Dimension Checker', file.name);
      showToast('Extracted image properties!', 'success');
    };
    img.src = URL.createObjectURL(file);
  };

  return (
    <div className="space-y-6">
      <div
        className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-indigo-400 transition-all cursor-pointer"
        onClick={() => fileInputRef.current?.click()}
      >
        <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
        <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Grid className="w-8 h-8" />
        </div>
        <p className="text-base font-semibold text-slate-800">Select Image to Inspect Dimensions & Resolution</p>
        <p className="text-sm text-slate-500 mt-1">Examine exact pixel dimensions, megapixels, aspect ratio, and file size</p>
      </div>

      {details && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
          <h3 className="font-bold text-slate-900 text-base border-b pb-3">Image Technical Specifications</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { label: 'File Name', val: details.fileName },
              { label: 'Resolution Width', val: `${details.width} px` },
              { label: 'Resolution Height', val: `${details.height} px` },
              { label: 'Aspect Ratio', val: details.aspectRatio },
              { label: 'Megapixels', val: details.megapixels },
              { label: 'File Size', val: details.fileSize },
              { label: 'MIME Format', val: details.mimeType },
            ].map((item, idx) => (
              <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">{item.label}</p>
                <p className="text-sm font-bold text-slate-800 mt-0.5 truncate">{item.val}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
