import React, { useState, useEffect } from 'react';
import { ALL_TOOLS, TOOL_CATEGORIES } from '../data/toolsData';
import { UserProfile } from '../types';
import { Search, Menu, X, ChevronDown, User, LogOut, Wrench, Sparkles, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { getCurrentUser, saveLocalSession } from '../lib/supabase';
import { useToast } from './Toast';

interface NavbarProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, onNavigate, onOpenSearch }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoriesDropdownOpen, setCategoriesDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    getCurrentUser().then(setCurrentUser);
  }, [currentRoute]);

  const handleLogout = async () => {
    await saveLocalSession(null);
    setCurrentUser(null);
    setUserDropdownOpen(false);
    showToast('Logged out successfully.', 'info');
    onNavigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* LOGO */}
        <div className="flex items-center gap-8">
          <button
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 text-left group focus:outline-none"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-1">
                Tool<span className="text-indigo-600">Nova</span>
              </span>
            </div>
          </button>

          {/* DESKTOP NAV LINKS */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              onClick={() => onNavigate('/')}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                currentRoute === '/' ? 'text-indigo-600 bg-indigo-50/80' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Home
            </button>

            <button
              onClick={() => onNavigate('/tools')}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                currentRoute === '/tools' ? 'text-indigo-600 bg-indigo-50/80' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Tools
            </button>

            {/* CATEGORIES DROPDOWN */}
            <div className="relative">
              <button
                onClick={() => setCategoriesDropdownOpen(!categoriesDropdownOpen)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
              >
                Categories
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {categoriesDropdownOpen && (
                <div
                  className="absolute top-full left-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-fadeIn"
                  onMouseLeave={() => setCategoriesDropdownOpen(false)}
                >
                  {TOOL_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        onNavigate(`/tools?category=${cat.id}`);
                        setCategoriesDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between"
                    >
                      <span className="text-sm font-semibold text-slate-800">{cat.name}</span>
                      <span className="text-xs text-slate-400">
                        {ALL_TOOLS.filter((t) => t.category === cat.id).length} tools
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => onNavigate('/pricing')}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                currentRoute === '/pricing' ? 'text-indigo-600 bg-indigo-50/80' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pricing
            </button>
          </nav>
        </div>

        {/* RIGHT ACTION BUTTONS */}
        <div className="hidden md:flex items-center gap-3">
          {/* SEARCH BUTTON */}
          <button
            onClick={onOpenSearch}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800 hover:bg-slate-100 text-xs font-medium transition-all"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Search tools...</span>
            <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] bg-white border border-slate-200 rounded font-mono text-slate-400">
              Ctrl+K
            </kbd>
          </button>

          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-indigo-400 transition-all bg-white"
              >
                <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">
                  {currentUser.email.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-slate-800 max-w-[100px] truncate">
                  {currentUser.full_name || currentUser.email.split('@')[0]}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                  <div className="px-4 py-2 border-b">
                    <p className="text-xs text-slate-400 font-semibold uppercase">Account</p>
                    <p className="text-xs font-bold text-slate-800 truncate">{currentUser.email}</p>
                  </div>

                  <button
                    onClick={() => {
                      onNavigate('/dashboard');
                      setUserDropdownOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <LayoutDashboard className="w-4 h-4 text-slate-500" />
                    User Dashboard
                  </button>

                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => {
                        onNavigate('/admin');
                        setUserDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 flex items-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4 text-indigo-600" />
                      Admin Control Panel
                    </button>
                  )}

                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 border-t mt-1"
                  >
                    <LogOut className="w-4 h-4 text-red-500" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('/login')}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors"
              >
                Sign In
              </button>
              <button
                onClick={() => onNavigate('/signup')}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-all"
              >
                Get Started
              </button>
            </div>
          )}
        </div>

        {/* MOBILE HAMBURGER BUTTON */}
        <div className="flex items-center gap-2 md:hidden">
          <button onClick={onOpenSearch} className="p-2 text-slate-600">
            <Search className="w-5 h-5" />
          </button>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-slate-600">
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 py-4 space-y-3">
          <button
            onClick={() => {
              onNavigate('/');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left py-2 font-semibold text-slate-800"
          >
            Home
          </button>
          <button
            onClick={() => {
              onNavigate('/tools');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left py-2 font-semibold text-slate-800"
          >
            All Tools
          </button>
          <button
            onClick={() => {
              onNavigate('/pricing');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left py-2 font-semibold text-slate-800"
          >
            Pricing
          </button>

          <div className="pt-2 border-t">
            {currentUser ? (
              <div className="space-y-2">
                <button
                  onClick={() => {
                    onNavigate('/dashboard');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left py-2 text-indigo-600 font-bold"
                >
                  My Dashboard
                </button>
                <button onClick={handleLogout} className="w-full text-left py-2 text-red-600 font-semibold">
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={() => {
                    onNavigate('/login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 border border-slate-300 rounded-xl font-semibold text-xs text-center"
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    onNavigate('/signup');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-semibold text-xs text-center"
                >
                  Get Started
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
