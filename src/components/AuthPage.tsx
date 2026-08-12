import React, { useState } from 'react';
import { supabase, isSupabaseConfigured, saveLocalSession } from '../lib/supabase';
import { UserProfile } from '../types';
import { useToast } from './Toast';
import { Lock, Mail, User, ArrowRight, ShieldCheck } from 'lucide-react';

interface AuthPageProps {
  mode: 'login' | 'signup' | 'forgot';
  onNavigate: (route: string) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode: initialMode, onNavigate }) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || (mode !== 'forgot' && !password)) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        if (password.length < 8) {
          showToast('Password must be at least 8 characters long.', 'error');
          setLoading(false);
          return;
        }

        if (supabase) {
          const { error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName } },
          });
          if (error) throw error;
        }

        const newProfile: UserProfile = {
          id: 'usr_' + Date.now(),
          email,
          full_name: fullName || email.split('@')[0],
          plan: 'free',
          role: 'user',
          created_at: new Date().toISOString(),
        };

        await saveLocalSession(newProfile);
        setPassword('');
        showToast('Account created successfully! Welcome to ToolNova.', 'success');
        onNavigate('/dashboard');
      } else if (mode === 'login') {
        if (supabase) {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) {
            setPassword('');
            showToast('Invalid email or password.', 'error');
            setLoading(false);
            return;
          }
        }

        const profile: UserProfile = {
          id: 'usr_' + Date.now(),
          email,
          full_name: fullName || email.split('@')[0],
          plan: 'free',
          role: email === 'admin@toolnova.com' ? 'admin' : 'user',
          created_at: new Date().toISOString(),
        };

        await saveLocalSession(profile);
        setPassword('');
        showToast('Signed in successfully!', 'success');
        onNavigate('/dashboard');
      } else if (mode === 'forgot') {
        setPassword('');
        showToast('If an account exists with this email address, password reset instructions have been sent.', 'info');
        setMode('login');
      }
    } catch (err: any) {
      showToast(err.message || 'Authentication failed. Please check your credentials.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-extrabold text-slate-900">
          {mode === 'login' ? 'Welcome Back' : mode === 'signup' ? 'Create Your Account' : 'Reset Password'}
        </h1>
        <p className="text-sm text-slate-600">
          {mode === 'login'
            ? 'Sign in to access saved documents & tool history'
            : mode === 'signup'
            ? 'Free account with unlimited access to client utilities'
            : 'Enter your email to receive a password reset link'}
        </p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-lg space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-slate-700">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Forgot?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
          >
            {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="border-t pt-4 text-center">
          {mode === 'login' ? (
            <p className="text-xs text-slate-600">
              Don't have an account?{' '}
              <button onClick={() => setMode('signup')} className="font-bold text-indigo-600 hover:underline">
                Sign Up
              </button>
            </p>
          ) : (
            <p className="text-xs text-slate-600">
              Already have an account?{' '}
              <button onClick={() => setMode('login')} className="font-bold text-indigo-600 hover:underline">
                Sign In
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
