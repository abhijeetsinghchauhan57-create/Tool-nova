import React, { useState } from 'react';
import { ALL_TOOLS, TOOL_CATEGORIES } from '../data/toolsData';
import { Search, Zap, ShieldCheck, Smartphone, Lock, Sparkles, ArrowRight, Star } from 'lucide-react';
import { DynamicIcon } from './DynamicIcon';

interface HomePageProps {
  onNavigate: (route: string) => void;
  onOpenSearch: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenSearch }) => {
  const [heroSearch, setHeroSearch] = useState('');

  const popularTools = ALL_TOOLS.filter((t) => t.isPopular);

  return (
    <div className="space-y-20 pb-12">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white pt-16 pb-12 sm:pt-20 sm:pb-16 border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 text-indigo-700 text-xs font-bold border border-indigo-200 shadow-sm animate-pulse">
            <Sparkles className="w-3.5 h-3.5" />
            100% Free Online Utilities • No Software Installation Needed
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Powerful Online Tools. <br />
              <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                Simple, Fast & Free.
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
              Convert, compress, calculate, create and manage your files with fast and easy-to-use online tools.
            </p>
          </div>

          {/* LARGE HERO SEARCH BAR */}
          <div className="max-w-2xl mx-auto relative group">
            <div className="flex items-center bg-white rounded-2xl shadow-xl border border-slate-200/90 p-2 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100 transition-all">
              <Search className="w-6 h-6 text-indigo-600 ml-3 shrink-0" />
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && heroSearch.trim()) {
                    onNavigate(`/tools?search=${encodeURIComponent(heroSearch)}`);
                  }
                }}
                placeholder="Search for a tool (e.g. JPG to PDF, Image Compressor, Percentage Calculator)..."
                className="w-full px-3 py-2 text-base font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
              />
              <button
                onClick={() => {
                  if (heroSearch.trim()) {
                    onNavigate(`/tools?search=${encodeURIComponent(heroSearch)}`);
                  } else {
                    onOpenSearch();
                  }
                }}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md transition-all shrink-0 text-sm"
              >
                Explore
              </button>
            </div>
          </div>

          {/* POPULAR TOOLS QUICK TAGS */}
          <div className="pt-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Popular Utilities</p>
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-3xl mx-auto">
              {popularTools.slice(0, 8).map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => onNavigate(`/tools/${tool.slug}`)}
                  className="px-3.5 py-1.5 bg-white border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-semibold rounded-xl shadow-sm transition-all flex items-center gap-1.5"
                >
                  <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5 text-indigo-600" />
                  {tool.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* TRUST INDICATORS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 bg-slate-50 border border-slate-200/80 rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <p className="font-extrabold text-slate-900 text-base">100% Free Tools</p>
              <p className="text-xs text-slate-500 mt-0.5">No hidden paywalls</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <p className="font-extrabold text-slate-900 text-base">Fast Processing</p>
              <p className="text-xs text-slate-500 mt-0.5">Instant browser execution</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <p className="font-extrabold text-slate-900 text-base">Mobile Friendly</p>
              <p className="text-xs text-slate-500 mt-0.5">Works on phone & desktop</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <p className="font-extrabold text-slate-900 text-base">Privacy Focused</p>
              <p className="text-xs text-slate-500 mt-0.5">Local browser session</p>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY BROWSER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Explore Tool Categories</h2>
            <p className="text-slate-600 text-sm mt-1">Browse our full suite of productivity tools and converters.</p>
          </div>
          <button
            onClick={() => onNavigate('/tools')}
            className="text-sm font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            View All {ALL_TOOLS.length} Tools
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {TOOL_CATEGORIES.map((cat) => {
            const catTools = ALL_TOOLS.filter((t) => t.category === cat.id);
            return (
              <div
                key={cat.id}
                className="bg-white p-6 rounded-3xl border border-slate-200 hover:border-indigo-400 hover:shadow-lg transition-all space-y-4 flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-sm">
                    <DynamicIcon name={cat.icon} className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900">{cat.name}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{cat.description}</p>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Top Tools</p>
                  <div className="flex flex-wrap gap-1.5">
                    {catTools.slice(0, 4).map((t) => (
                      <button
                        key={t.id}
                        onClick={() => onNavigate(`/tools/${t.slug}`)}
                        className="px-2.5 py-1 bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-semibold rounded-lg transition-colors"
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => onNavigate(`/tools?category=${cat.id}`)}
                  className="w-full py-2.5 bg-slate-900 hover:bg-indigo-600 text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  Explore {cat.name} ({catTools.length})
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
