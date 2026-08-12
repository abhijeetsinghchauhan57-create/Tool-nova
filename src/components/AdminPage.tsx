import React, { useState, useEffect } from 'react';
import { getCurrentUser, getContactMessages } from '../lib/supabase';
import { UserProfile, ContactMessage } from '../types';
import { ShieldCheck, Users, Activity, MessageSquare, Wrench, Lock } from 'lucide-react';
import { ALL_TOOLS } from '../data/toolsData';

interface AdminPageProps {
  onNavigate: (route: string) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigate }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [messages, setMessages] = useState<ContactMessage[]>([]);

  useEffect(() => {
    getCurrentUser().then((u) => {
      if (!u || u.role !== 'admin') {
        onNavigate('/login');
        return;
      }
      setUser(u);
    });

    setMessages(getContactMessages());
  }, [onNavigate]);

  if (!user || user.role !== 'admin') return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* HEADER */}
      <div className="flex items-center gap-3 bg-slate-900 text-white p-6 rounded-3xl shadow-lg">
        <ShieldCheck className="w-8 h-8 text-indigo-400 shrink-0" />
        <div>
          <h1 className="text-2xl font-extrabold">Admin Control Panel</h1>
          <p className="text-xs text-slate-400">System overview, tool metrics & user communications</p>
        </div>
      </div>

      {/* METRICS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Registered Users</p>
            <p className="text-2xl font-extrabold text-slate-900">1,240</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Active Utilities</p>
            <p className="text-2xl font-extrabold text-slate-900">{ALL_TOOLS.length}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Support Messages</p>
            <p className="text-2xl font-extrabold text-slate-900">{messages.length}</p>
          </div>
        </div>
      </div>

      {/* CONTACT MESSAGES */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Inbound Support Messages</h3>
        {messages.length > 0 ? (
          <div className="divide-y border rounded-xl overflow-hidden">
            {messages.map((msg) => (
              <div key={msg.id} className="p-4 space-y-1 hover:bg-slate-50">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-800">{msg.name} ({msg.email})</span>
                  <span className="text-slate-400">{new Date(msg.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-slate-600">{msg.message}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 italic">No support messages submitted yet.</p>
        )}
      </div>
    </div>
  );
};
