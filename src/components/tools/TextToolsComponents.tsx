import React, { useState } from 'react';
import { Copy, Check, Trash2, AlignLeft, Type, FileText, Search, RefreshCw, Layers, SlidersHorizontal, ListFilter, Sparkles } from 'lucide-react';
import { useToast } from '../Toast';
import { recordToolUsage } from '../../lib/supabase';

// ============================================================================
// 1. WORD COUNTER TOOL
// ============================================================================
export const WordCounterTool: React.FC = () => {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charsWithSpaces = text.length;
  const charsNoSpaces = text.replace(/\s/g, '').length;
  const sentences = text.trim() ? text.split(/[.!?]+/).filter(Boolean).length : 0;
  const paragraphs = text.trim() ? text.split(/\n+/).filter(Boolean).length : 0;
  const readingTime = Math.ceil(words / 200); // avg 200 wpm
  const speakingTime = Math.ceil(words / 130); // avg 130 wpm

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast('Text copied to clipboard!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {[
          { label: 'Words', val: words.toLocaleString(), color: 'bg-indigo-50 text-indigo-700' },
          { label: 'Characters', val: charsWithSpaces.toLocaleString(), color: 'bg-emerald-50 text-emerald-700' },
          { label: 'Sentences', val: sentences.toLocaleString(), color: 'bg-blue-50 text-blue-700' },
          { label: 'Paragraphs', val: paragraphs.toLocaleString(), color: 'bg-amber-50 text-amber-700' },
          { label: 'Reading Time', val: `${readingTime} min`, color: 'bg-purple-50 text-purple-700' },
          { label: 'Speaking Time', val: `${speakingTime} min`, color: 'bg-rose-50 text-rose-700' },
        ].map((item, idx) => (
          <div key={idx} className={`p-4 rounded-xl border border-slate-200/80 text-center ${item.color}`}>
            <p className="text-2xl font-extrabold">{item.val}</p>
            <p className="text-xs font-semibold mt-1 opacity-80">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex justify-between items-center">
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Type or Paste Text Below</label>
          <div className="flex gap-2">
            <button
              onClick={() => { setText(''); showToast('Cleared text area.', 'info'); }}
              className="text-xs text-slate-500 hover:text-red-600 font-semibold px-2 py-1 rounded"
            >
              Clear
            </button>
            <button
              onClick={handleCopy}
              className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold px-3 py-1 rounded-lg flex items-center gap-1"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            recordToolUsage('word-counter', 'Word Counter', 'Active Typing');
          }}
          placeholder="Paste your content, article, or essay here to view live word & character analytics..."
          className="w-full h-64 p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-800 text-sm leading-relaxed"
        />
      </div>
    </div>
  );
};

// ============================================================================
// 2. CHARACTER COUNTER TOOL
// ============================================================================
export const CharacterCounterTool: React.FC = () => {
  const [text, setText] = useState('');
  const { showToast } = useToast();

  const totalChars = text.length;
  const noSpaceChars = text.replace(/\s/g, '').length;
  const byteSize = new Blob([text]).size;

  const limits = [
    { name: 'X / Twitter Post', max: 280, current: totalChars },
    { name: 'SMS Single Message', max: 160, current: totalChars },
    { name: 'SEO Meta Title', max: 60, current: totalChars },
    { name: 'SEO Meta Description', max: 160, current: totalChars },
    { name: 'LinkedIn Post', max: 3000, current: totalChars },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center">
          <p className="text-3xl font-black text-indigo-600">{totalChars.toLocaleString()}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">Total Characters (With Spaces)</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center">
          <p className="text-3xl font-black text-emerald-600">{noSpaceChars.toLocaleString()}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">Characters (No Spaces)</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center">
          <p className="text-3xl font-black text-blue-600">{byteSize.toLocaleString()} B</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">Memory Size (Bytes)</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Social Media & SEO Limits Tracker</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {limits.map((item, idx) => {
            const pct = Math.min(100, Math.round((item.current / item.max) * 100));
            const isOver = item.current > item.max;
            return (
              <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="text-slate-800">{item.name}</span>
                  <span className={isOver ? 'text-red-600 font-extrabold' : 'text-slate-600'}>
                    {item.current} / {item.max}
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${isOver ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          recordToolUsage('character-counter', 'Character Counter', 'Active Input');
        }}
        placeholder="Type or paste text here to monitor character metrics..."
        className="w-full h-56 p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
      />
    </div>
  );
};

// ============================================================================
// 3. SENTENCE COUNTER TOOL
// ============================================================================
export const SentenceCounterTool: React.FC = () => {
  const [text, setText] = useState('');

  const sentencesList = text.trim() ? text.split(/(?<=[.!?])\s+/).filter(Boolean) : [];
  const totalSentences = sentencesList.length;
  const totalWords = text.trim() ? text.trim().split(/\s+/).length : 0;
  const avgWordsPerSentence = totalSentences > 0 ? (totalWords / totalSentences).toFixed(1) : '0';

  // Flesch Reading Ease estimate
  const totalSyllables = (text.match(/[aeiouy]{1,2}/gi) || []).length;
  const fleschScore = totalWords > 0 && totalSentences > 0
    ? Math.max(0, Math.min(100, Math.round(206.835 - 1.015 * (totalWords / totalSentences) - 84.6 * (totalSyllables / totalWords))))
    : 100;

  let readabilityLabel = 'Easy / Grade 6';
  if (fleschScore < 30) readabilityLabel = 'Very Very Hard / Academic';
  else if (fleschScore < 50) readabilityLabel = 'Hard / College Level';
  else if (fleschScore < 70) readabilityLabel = 'Standard / High School';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center">
          <p className="text-3xl font-black text-indigo-600">{totalSentences}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">Total Sentences</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center">
          <p className="text-3xl font-black text-emerald-600">{avgWordsPerSentence}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">Avg Words / Sentence</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center">
          <p className="text-3xl font-black text-purple-600">{fleschScore} / 100</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">Readability Ease ({readabilityLabel})</p>
        </div>
      </div>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          recordToolUsage('sentence-counter', 'Sentence Counter', 'Active Input');
        }}
        placeholder="Type or paste sentences here..."
        className="w-full h-56 p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
      />
    </div>
  );
};

// ============================================================================
// 4. LINE COUNTER TOOL
// ============================================================================
export const LineCounterTool: React.FC = () => {
  const [text, setText] = useState('');

  const lines = text.split('\n');
  const totalLines = lines.length;
  const nonEmptyLines = lines.filter((l) => l.trim().length > 0).length;
  const emptyLines = totalLines - nonEmptyLines;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 text-center">
          <p className="text-2xl font-black text-indigo-600">{totalLines}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">Total Lines</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 text-center">
          <p className="text-2xl font-black text-emerald-600">{nonEmptyLines}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">Non-Empty Lines</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 text-center">
          <p className="text-2xl font-black text-amber-600">{emptyLines}</p>
          <p className="text-xs font-semibold text-slate-500 mt-1">Empty / Blank Lines</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex gap-4 h-64">
        <div className="select-none text-right font-mono text-xs text-slate-400 border-r pr-3 py-2 overflow-hidden space-y-1">
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            recordToolUsage('line-counter', 'Line Counter', 'Active Input');
          }}
          placeholder="Paste text or code here to view exact line numbers and counts..."
          className="w-full h-full font-mono text-xs p-2 focus:outline-none resize-none"
        />
      </div>
    </div>
  );
};

// ============================================================================
// 5. CASE CONVERTER TOOL
// ============================================================================
export const CaseConverterTool: React.FC = () => {
  const [text, setText] = useState('');
  const { showToast } = useToast();

  const toUpper = () => { setText(text.toUpperCase()); showToast('Converted to UPPERCASE', 'success'); };
  const toLower = () => { setText(text.toLowerCase()); showToast('Converted to lowercase', 'success'); };
  const toTitle = () => {
    setText(text.toLowerCase().replace(/(?:^|\s|-)\S/g, (a) => a.toUpperCase()));
    showToast('Converted to Title Case', 'success');
  };
  const toSentence = () => {
    setText(text.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (_, p1, p2) => p1 + p2.toUpperCase()));
    showToast('Converted to Sentence case', 'success');
  };
  const toCamel = () => {
    setText(text.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase()));
    showToast('Converted to camelCase', 'success');
  };
  const toSnake = () => {
    setText(text.toLowerCase().trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, ''));
    showToast('Converted to snake_case', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'UPPERCASE', fn: toUpper },
          { label: 'lowercase', fn: toLower },
          { label: 'Title Case', fn: toTitle },
          { label: 'Sentence case', fn: toSentence },
          { label: 'camelCase', fn: toCamel },
          { label: 'snake_case', fn: toSnake },
        ].map((item, idx) => (
          <button
            key={idx}
            onClick={() => { item.fn(); recordToolUsage('case-converter', 'Case Converter', item.label); }}
            className="px-4 py-2.5 bg-slate-100 hover:bg-indigo-600 hover:text-white font-bold text-xs rounded-xl transition-all border border-slate-200"
          >
            {item.label}
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste text here to change casing..."
        className="w-full h-64 p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
      />
    </div>
  );
};

// ============================================================================
// 6. REMOVE DUPLICATE LINES TOOL
// ============================================================================
export const RemoveDuplicateLinesTool: React.FC = () => {
  const [text, setText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const { showToast } = useToast();

  const handleRemove = () => {
    const lines = text.split('\n');
    const seen = new Set<string>();
    const uniqueLines: string[] = [];

    for (const line of lines) {
      const key = caseSensitive ? line : line.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        uniqueLines.push(line);
      }
    }

    setText(uniqueLines.join('\n'));
    recordToolUsage('remove-duplicate-lines', 'Remove Duplicate Lines', 'Deduplicated');
    showToast(`Removed ${lines.length - uniqueLines.length} duplicate line(s)!`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200">
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={caseSensitive}
            onChange={(e) => setCaseSensitive(e.target.checked)}
            className="rounded text-indigo-600 focus:ring-indigo-500"
          />
          Case Sensitive Matching
        </label>

        <button
          onClick={handleRemove}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-2"
        >
          <ListFilter className="w-4 h-4" />
          Remove Duplicate Lines
        </button>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste list of items or lines to remove duplicates..."
        className="w-full h-64 p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
      />
    </div>
  );
};

// ============================================================================
// 7. TEXT CLEANER TOOL
// ============================================================================
export const TextCleanerTool: React.FC = () => {
  const [text, setText] = useState('');
  const { showToast } = useToast();

  const cleanExtraSpaces = () => {
    setText(text.replace(/[ \t]+/g, ' ').replace(/^\s+|\s+$/gm, ''));
    showToast('Cleaned extra spaces!', 'success');
  };

  const removeBlankLines = () => {
    setText(text.split('\n').filter((l) => l.trim() !== '').join('\n'));
    showToast('Removed blank lines!', 'success');
  };

  const stripHtml = () => {
    setText(text.replace(/<[^>]*>?/gm, ''));
    showToast('Stripped HTML tags!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <button onClick={cleanExtraSpaces} className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl border border-indigo-200">
          Clean Extra Spaces
        </button>
        <button onClick={removeBlankLines} className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl border border-emerald-200">
          Remove Blank Lines
        </button>
        <button onClick={stripHtml} className="px-4 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold text-xs rounded-xl border border-amber-200">
          Strip HTML Tags
        </button>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste text to clean whitespace, blank lines, or HTML tags..."
        className="w-full h-64 p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
      />
    </div>
  );
};

// ============================================================================
// 8. TEXT FORMATTER TOOL
// ============================================================================
export const TextFormatterTool: React.FC = () => {
  const [text, setText] = useState('');
  const { showToast } = useToast();

  const toBulletList = () => {
    setText(text.split('\n').map((l) => (l.trim() ? `• ${l.replace(/^[•\d\.\s-]+/, '').trim()}` : '')).join('\n'));
    showToast('Formatted as bullet list!', 'success');
  };

  const toNumberedList = () => {
    let idx = 1;
    setText(text.split('\n').map((l) => (l.trim() ? `${idx++}. ${l.replace(/^[•\d\.\s-]+/, '').trim()}` : '')).join('\n'));
    showToast('Formatted as numbered list!', 'success');
  };

  const toJsonArray = () => {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    setText(JSON.stringify(lines, null, 2));
    showToast('Formatted as JSON array!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <button onClick={toBulletList} className="px-4 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow">
          • Bullet List
        </button>
        <button onClick={toNumberedList} className="px-4 py-2.5 bg-slate-800 text-white font-bold text-xs rounded-xl shadow">
          1. Numbered List
        </button>
        <button onClick={toJsonArray} className="px-4 py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow">
          [ ] JSON Array
        </button>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste items here to convert to lists or JSON..."
        className="w-full h-64 p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
      />
    </div>
  );
};

// ============================================================================
// 9. FIND AND REPLACE TOOL
// ============================================================================
export const FindAndReplaceTool: React.FC = () => {
  const [text, setText] = useState('');
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const { showToast } = useToast();

  const handleReplace = () => {
    if (!find) return;
    const re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    const newText = text.replace(re, replace);
    const matches = (text.match(re) || []).length;
    setText(newText);
    showToast(`Replaced ${matches} occurrence(s)!`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-4 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Find Text</label>
          <input
            type="text"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Search word or phrase..."
            className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Replace With</label>
          <input
            type="text"
            value={replace}
            onChange={(e) => setReplace(e.target.value)}
            placeholder="Replacement string..."
            className="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium"
          />
        </div>
        <div className="sm:col-span-2 flex justify-end">
          <button
            onClick={handleReplace}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            Find & Replace All
          </button>
        </div>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste text here to perform search and replace..."
        className="w-full h-64 p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
      />
    </div>
  );
};

// ============================================================================
// 10. LOREM IPSUM GENERATOR TOOL
// ============================================================================
export const LoremIpsumGeneratorTool: React.FC = () => {
  const [count, setCount] = useState<number>(3);
  const [type, setType] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [output, setOutput] = useState('');
  const { showToast } = useToast();

  const generateLorem = () => {
    const loremWords = [
      'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do',
      'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim',
      'ad', 'minim', 'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip'
    ];

    let result = '';
    if (type === 'words') {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push(loremWords[i % loremWords.length]);
      }
      result = arr.join(' ');
    } else if (type === 'sentences') {
      const s = [];
      for (let i = 0; i < count; i++) {
        s.push('Lorem ipsum dolor sit amet, consectetur adipiscing elit.');
      }
      result = s.join(' ');
    } else {
      const p = [];
      for (let i = 0; i < count; i++) {
        p.push('Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.');
      }
      result = p.join('\n\n');
    }

    setOutput(result);
    recordToolUsage('lorem-ipsum-generator', 'Lorem Ipsum Generator', `${count} ${type}`);
    showToast('Generated placeholder text!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-wrap items-center gap-4">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Quantity</label>
          <input
            type="number"
            min="1"
            max="50"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="w-24 px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as any)}
            className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
          >
            <option value="paragraphs">Paragraphs</option>
            <option value="sentences">Sentences</option>
            <option value="words">Words</option>
          </select>
        </div>

        <button
          onClick={generateLorem}
          className="mt-5 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          Generate Text
        </button>
      </div>

      <textarea
        value={output}
        readOnly
        placeholder="Generated dummy text will appear here..."
        className="w-full h-64 p-4 rounded-xl border border-slate-300 bg-slate-50 text-slate-800 text-sm leading-relaxed"
      />
    </div>
  );
};
