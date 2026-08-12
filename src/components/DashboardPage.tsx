import React, { useState, useEffect } from 'react';
import { getCurrentUser, getLocalHistory, clearLocalHistory, getSavedDocuments, deleteSavedDocument, getPaymentTransactions } from '../lib/supabase';
import { UserProfile, ToolUsageRecord, SavedDocument, PaymentTransaction } from '../types';
import { LayoutDashboard, FileText, Clock, Trash2, Shield, Sparkles, User, LogOut, Download, CreditCard, CheckCircle2, RefreshCw } from 'lucide-react';
import { useToast } from './Toast';

interface DashboardPageProps {
  onNavigate: (route: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [history, setHistory] = useState<ToolUsageRecord[]>([]);
  const [documents, setDocuments] = useState<SavedDocument[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const { showToast } = useToast();

  useEffect(() => {
    getCurrentUser().then((u) => {
      if (!u) {
        onNavigate('/login');
        return;
      }
      setUser(u);
      setTransactions(getPaymentTransactions(u.id));
      setHistory(getLocalHistory(u.id));
      setDocuments(getSavedDocuments(u.id));
    });
  }, [onNavigate]);

  const handleClearHistory = () => {
    if (user) {
      clearLocalHistory(user.id);
      setHistory([]);
      showToast('Cleared tool usage history.', 'info');
    }
  };

  const handleDeleteDoc = (id: string) => {
    if (user) {
      const deleted = deleteSavedDocument(id, user.id);
      if (deleted) {
        setDocuments((prev) => prev.filter((d) => d.id !== id));
        showToast('Deleted saved document.', 'info');
      } else {
        showToast('Failed to delete document or unauthorized.', 'error');
      }
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* WELCOME BANNER */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white p-8 rounded-3xl shadow-xl flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur text-white text-2xl font-bold flex items-center justify-center border border-white/20">
            {user.email.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Welcome back, {user.full_name || 'User'}!</h1>
            <p className="text-sm text-indigo-200 mt-1">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3.5 py-1.5 bg-white/20 backdrop-blur text-white text-xs font-bold rounded-full border border-white/30 uppercase tracking-wider">
            Plan: {user.plan === 'pro' ? `Pro (${user.plan_type || 'Active'})` : 'Free'}
          </span>
          {user.plan === 'free' ? (
            <button
              onClick={() => onNavigate('/pricing')}
              className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> Upgrade to Pro
            </button>
          ) : (
            <button
              onClick={() => onNavigate('/pricing')}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Extend / Change Plan
            </button>
          )}
        </div>
      </div>

      {/* SUBSCRIPTION & PLAN DETAILS CARD */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Subscription & Plan Status</h3>
              <p className="text-xs text-slate-500">Manage active pass, billing details, and pass validity</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('/pricing')}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
          >
            View Pricing Plans
          </button>
        </div>

        {user.plan === 'pro' ? (
          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-extrabold rounded-full uppercase tracking-wider">
                  Active Pro Member
                </span>
                <h4 className="text-xl font-extrabold text-slate-900 mt-1 capitalize">
                  ToolNova {user.plan_type ? `${user.plan_type} Pro Pass` : 'Pro Pass'}
                </h4>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-500 uppercase">Provider / Transaction ID</p>
                <p className="text-xs font-mono text-slate-700">
                  Razorpay ({user.razorpay_payment_id || user.razorpay_order_id || user.razorpay_subscription_id || 'Active'})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-xs">
              <div>
                <p className="text-slate-500 font-medium">Activated On</p>
                <p className="font-bold text-slate-800">
                  {user.started_at ? new Date(user.started_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Active'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 font-medium">Valid Until / Expiration</p>
                <p className="font-bold text-slate-800">
                  {user.expires_at ? new Date(user.expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Active'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 font-medium">Auto-Renewal / Renewal Type</p>
                <p className="font-bold text-slate-800">
                  {user.plan_type === 'weekly' ? '7-Day Pass (no auto-renew)' : 'Active Recurring Subscription'}
                </p>
              </div>
            </div>

            {user.razorpay_subscription_id && (
              <div className="pt-2 flex justify-end">
                <button
                  onClick={async () => {
                    if (confirm('Are you sure you want to cancel your recurring subscription? Your Pro features will remain active until the end of your current billing period.')) {
                      try {
                        const res = await fetch('/api/payment/cancel-subscription', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            subscriptionId: user.razorpay_subscription_id,
                            userId: user.id,
                          }),
                        });
                        const data = await res.json();
                        if (res.ok && data.success) {
                          showToast('Subscription cancelled. Access remains active until period end.', 'info');
                        } else {
                          alert(data.error || 'Failed to cancel subscription');
                        }
                      } catch (err: any) {
                        alert(err.message || 'Cancellation error');
                      }
                    }
                  }}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
                >
                  Cancel Subscription
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-indigo-50/50 p-6 rounded-2xl border border-indigo-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h4 className="text-base font-extrabold text-slate-900">You are currently on the Free Plan</h4>
              <p className="text-xs text-slate-600 mt-1 max-w-lg">
                Upgrade to Weekly Pro (₹29 / 7 days), Monthly Pro (₹399 / mo), or Yearly Pro (₹2,999 / yr) for batch PDF & image processing and zero advertising.
              </p>
            </div>
            <button
              onClick={() => onNavigate('/pricing')}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs rounded-xl shadow transition-all shrink-0 cursor-pointer"
            >
              Choose Pro Plan
            </button>
          </div>
        )}
      </div>

      {/* PAYMENT & SUBSCRIPTION HISTORY SECTION */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-slate-800">Payment & Billing History</h3>
          </div>
          <span className="text-xs font-medium text-slate-500">{transactions.length} record(s)</span>
        </div>

        {transactions.length > 0 ? (
          <div className="divide-y border rounded-2xl overflow-hidden text-xs">
            {transactions.map((tx) => (
              <div key={tx.id} className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-900 capitalize">
                      {tx.plan_name || `${tx.plan_type} Pro Plan`}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-extrabold rounded-full uppercase">
                      {tx.status}
                    </span>
                  </div>
                  <p className="text-slate-500 font-mono text-[11px]">
                    Payment ID: {tx.razorpay_payment_id || tx.razorpay_order_id || 'N/A'} {tx.invoice_id ? `| Invoice: ${tx.invoice_id}` : ''}
                  </p>
                </div>
                <div className="text-right space-y-1">
                  <p className="font-extrabold text-slate-900 text-sm">₹{tx.amount}</p>
                  <p className="text-slate-400 text-[11px]">
                    {new Date(tx.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 bg-slate-50 border border-dashed rounded-2xl text-center space-y-1">
            <p className="text-xs text-slate-600 font-medium">No previous payments recorded yet.</p>
            <p className="text-[11px] text-slate-400">When you purchase or renew a Pro pass, invoice receipts and transaction IDs will be logged here.</p>
          </div>
        )}
      </div>

      {/* STATS OVERVIEW */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Total Tools Used</p>
            <p className="text-2xl font-extrabold text-slate-900">{history.length}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Saved Documents</p>
            <p className="text-2xl font-extrabold text-slate-900">{documents.length}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Account Status</p>
            <p className="text-2xl font-extrabold text-slate-900 capitalize">{user.role || 'Member'}</p>
          </div>
        </div>
      </div>

      {/* SAVED DOCUMENTS SECTION */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Saved Documents & Drafts</h3>
        {documents.length > 0 ? (
          <div className="divide-y border rounded-xl overflow-hidden">
            {documents.map((doc) => (
              <div key={doc.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{doc.name}</p>
                    <p className="text-xs text-slate-500">{new Date(doc.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <button onClick={() => handleDeleteDoc(doc.id)} className="text-slate-400 hover:text-red-600 p-1 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 italic">No saved documents yet. Created resumes or drafts will appear here.</p>
        )}
      </div>

      {/* TOOL HISTORY SECTION */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-800">Recent Tool Activity History</h3>
          {history.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="text-xs font-semibold text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear History
            </button>
          )}
        </div>

        {history.length > 0 ? (
          <div className="divide-y border rounded-xl overflow-hidden">
            {history.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{item.file_name || item.tool_id}</p>
                  <p className="text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</p>
                </div>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full uppercase">
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 italic">No tool history logged yet. Start converting or calculating!</p>
        )}
      </div>
    </div>
  );
};

