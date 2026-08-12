import React, { useRef, useState } from 'react';
import { Upload, FileText, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { useToast } from '../Toast';
import { validateFileSecurity } from '../../lib/fileSecurity';

interface CommonFileUploaderProps {
  accept: string;
  multiple?: boolean;
  onFilesSelected: (files: File[]) => void;
  title?: string;
  subtitle?: string;
  maxSizeBytes?: number; // Default 50MB
  iconType?: 'pdf' | 'image' | 'generic';
}

export const CommonFileUploader: React.FC<CommonFileUploaderProps> = ({
  accept,
  multiple = false,
  onFilesSelected,
  title = 'Click or Drag & Drop files here to upload',
  subtitle = 'Files are processed locally in your browser',
  maxSizeBytes = 50 * 1024 * 1024,
  iconType = 'generic',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFiles = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    const validFiles: File[] = [];
    const allowedExts = accept
      ? accept.split(',').map((a) => a.trim().replace(/^\./, '').toLowerCase()).filter(Boolean)
      : ['*'];

    for (const file of files) {
      const securityCheck = await validateFileSecurity(file, allowedExts, maxSizeBytes);
      if (!securityCheck.valid) {
        showToast(securityCheck.error || `File "${file.name}" failed security check.`, 'error');
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`relative border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all ${
        isDragging
          ? 'border-indigo-600 bg-indigo-50/80 scale-[1.01]'
          : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50 hover:border-indigo-400'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          handleFiles(e.target.files);
          // reset input value so selecting same file again triggers change event
          if (fileInputRef.current) fileInputRef.current.value = '';
        }}
        className="hidden"
      />

      <div className="w-16 h-16 rounded-2xl bg-indigo-100/70 text-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-sm">
        {iconType === 'pdf' ? (
          <FileText className="w-8 h-8" />
        ) : iconType === 'image' ? (
          <ImageIcon className="w-8 h-8" />
        ) : (
          <Upload className="w-8 h-8" />
        )}
      </div>

      <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{subtitle}</p>

      <div className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-md transition-all">
        <Upload className="w-4 h-4" />
        <span>{multiple ? 'Choose Files' : 'Choose File'}</span>
      </div>
    </div>
  );
};
