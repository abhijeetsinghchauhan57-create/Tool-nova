import React, { useState } from 'react';
import { submitContactMessage } from '../lib/supabase';
import { useToast } from './Toast';
import { Mail, Send, Shield, Lock, FileText, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface ContactPageProps {
  onNavigate: (route: string) => void;
}

export const ContactPage: React.FC<ContactPageProps> = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !message) {
      showToast('Please fill out all fields.', 'error');
      return;
    }

    setLoading(true);
    await submitContactMessage(name, email, message);
    setLoading(false);

    setName('');
    setEmail('');
    setMessage('');
    showToast('Your message has been sent to ToolNova support!', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-extrabold text-slate-900">Contact ToolNova Support</h1>
        <p className="text-sm text-slate-600">Have questions, feedback, or feature requests? Send us a message.</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-lg space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Your Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Message</label>
            <textarea
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            {loading ? 'Sending Message...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6 text-slate-700 leading-relaxed">
      <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
      <p className="text-xs text-slate-500">Last updated: August 2026</p>

      <div className="space-y-4 text-sm bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-900 text-base">1. Local & Client-Side File Security</h3>
        <p>
          ToolNova operates on a privacy-first architecture. All file conversions, image compression, PDF manipulations, and calculations occur in client memory inside your web browser. Files uploaded to utilities are never stored permanently on remote servers.
        </p>

        <h3 className="font-bold text-slate-900 text-base">2. Information We Collect</h3>
        <p>
          If you create a ToolNova account, we store your email address and full name to manage account authentication and draft document synchronization.
        </p>

        <h3 className="font-bold text-slate-900 text-base">3. Cookies & Local Data</h3>
        <p>
          We use browser local storage to save your recent tool history logs and favorite tool preferences.
        </p>
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6 text-slate-700 leading-relaxed">
      <h1 className="text-3xl font-extrabold text-slate-900">Terms of Service</h1>
      <p className="text-xs text-slate-500">Last updated: August 2026</p>

      <div className="space-y-4 text-sm bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-900 text-base">1. Acceptance of Terms</h3>
        <p>By accessing or using ToolNova, you agree to be bound by these Terms of Service.</p>

        <h3 className="font-bold text-slate-900 text-base">2. Acceptable Use</h3>
        <p>You agree not to upload malicious software, corrupted files, or illegal content through ToolNova utilities.</p>
      </div>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    { q: 'Is ToolNova completely free to use?', a: 'Yes! All 55+ online tools are accessible for free without mandatory subscriptions.' },
    { q: 'Are my uploaded PDF or image files secure?', a: 'Yes! ToolNova executes processing directly in your browser. Files do not remain on cloud servers.' },
    { q: 'What file size limits are supported?', a: 'Free usage supports files up to 25MB, while Pro supports batch processing up to 200MB.' },
    { q: 'Do I need an account to use the tools?', a: 'No account is required for quick tool execution. An account allows saving resume drafts and sync history.' },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-extrabold text-slate-900">Frequently Asked Questions</h1>
        <p className="text-sm text-slate-600">Find answers to common questions regarding ToolNova utilities.</p>
      </div>

      <div className="space-y-3">
        {faqs.map((f, idx) => (
          <div key={idx} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <button
              onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              className="w-full p-5 text-left font-bold text-slate-800 text-base flex justify-between items-center"
            >
              <span>{f.q}</span>
              {openIdx === idx ? <ChevronUp className="w-5 h-5 text-indigo-600" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
            </button>
            {openIdx === idx && <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t pt-3">{f.a}</div>}
          </div>
        ))}
      </div>
    </div>
  );
};
