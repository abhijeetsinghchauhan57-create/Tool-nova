import React, { useState, useEffect } from 'react';
import { ALL_TOOLS } from '../data/toolsData';
import { Search, X, ChevronRight, Sparkles } from 'lucide-react';
import { DynamicIcon } from './DynamicIcon';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTool: (slug: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose, onSelectTool }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else setQuery('');
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = ALL_TOOLS.filter((t) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.categoryName.toLowerCase().includes(q) ||
      t.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center pt-16 px-4 animate-fadeIn">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]">
        {/* SEARCH INPUT */}
        <div className="p-4 border-b border-slate-200 flex items-center gap-3">
          <Search className="w-5 h-5 text-indigo-600 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 55+ online tools (e.g. JPG to PDF, EMI calculator, QR code)..."
            className="w-full text-base font-semibold text-slate-800 placeholder-slate-400 focus:outline-none"
          />
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* RESULTS LIST */}
        <div className="p-2 overflow-y-auto flex-1 space-y-1">
          {filtered.length > 0 ? (
            filtered.map((tool) => (
              <div
                key={tool.id}
                onClick={() => {
                  onSelectTool(tool.slug);
                  onClose();
                }}
                className="p-3 rounded-2xl hover:bg-slate-50 transition-all cursor-pointer flex items-center justify-between group border border-transparent hover:border-slate-200"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <DynamicIcon name={tool.iconName} className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-slate-800 text-sm">{tool.name}</p>
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-semibold rounded-md uppercase">
                        {tool.categoryName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate max-w-md">{tool.description}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
              </div>
            ))
          ) : (
            <div className="p-12 text-center text-slate-500 space-y-2">
              <p className="font-bold text-slate-700 text-base">No tools found matching "{query}"</p>
              <p className="text-xs">Try searching for keywords like "pdf", "convert", "calculator", or "image".</p>
            </div>
          )}
        </div>

        {/* FOOTER HINT */}
        <div className="px-4 py-2 bg-slate-50 border-t text-xs text-slate-500 flex justify-between items-center">
          <span>Showing {filtered.length} available utilities</span>
          <kbd className="px-2 py-0.5 bg-white border rounded text-[10px] font-mono">ESC to close</kbd>
        </div>
      </div>
    </div>
  );
};
