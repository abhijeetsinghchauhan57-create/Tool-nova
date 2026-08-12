import React, { useState } from 'react';
import { Check, Sparkles, Shield, Zap, AlertCircle, X, Loader2, CheckCircle2, Lock } from 'lucide-react';
import { getCurrentUser, saveLocalSession, recordPaymentTransaction } from '../lib/supabase';
import { useToast } from './Toast';

interface PricingPageProps {
  onNavigate: (route: string) => void;
}

type CheckoutStatus = 'idle' | 'creating_order' | 'opening_checkout' | 'processing_payment' | 'verifying_payment' | 'success' | 'failed' | 'cancelled';

export const PricingPage: React.FC<PricingPageProps> = ({ onNavigate }) => {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [checkoutStatus, setCheckoutStatus] = useState<CheckoutStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const { showToast } = useToast();

  // Function to load Razorpay SDK dynamically
  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleSelectPlan = async (planKey: 'WEEKLY' | 'MONTHLY' | 'YEARLY') => {
    setPaymentError(null);
    setLoadingPlan(planKey);
    setCheckoutStatus('creating_order');
    setStatusMessage('Checking account status...');

    try {
      const user = await getCurrentUser();

      // REQUIRE LOGIN FIRST
      if (!user) {
        setLoadingPlan(null);
        setCheckoutStatus('idle');
        showToast('Please log in or create an account before choosing a Pro plan.', 'info');
        onNavigate('/login');
        return;
      }

      setStatusMessage('Creating secure server-side payment order...');

      // Load Razorpay Checkout SDK
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error('Failed to load Razorpay Checkout SDK. Please check your network connection.');
      }

      let res: Response;
      let initData: any;

      if (planKey === 'WEEKLY') {
        // One-time order for ₹29 (7 days)
        res = await fetch('/api/payment/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ planKey: 'WEEKLY', userId: user.id }),
        });
      } else {
        // Recurring subscription or order for Monthly (₹399) or Yearly (₹2,999)
        res = await fetch('/api/payment/create-subscription', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ planKey, userId: user.id }),
        });
      }

      initData = await res.json();

      if (!res.ok || !initData.success) {
        throw new Error(initData.error || `Failed to create payment order for ${planKey} plan`);
      }

      setCheckoutStatus('opening_checkout');
      setStatusMessage('Opening secure Razorpay Checkout modal...');

      // Configure Razorpay Standard Web Checkout
      const options: any = {
        key: initData.keyId || 'rzp_test_TNDrLTVDPZIphv',
        name: 'ToolNova',
        description: initData.planName || `ToolNova Pro ${planKey}`,
        image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        retry: {
          enabled: true,
          max_count: 2,
        },
        config: {
          display: {
            blocks: {
              upi: {
                name: 'Pay via UPI / QR / Apps (GPay, PhonePe, Paytm, BHIM)',
                instruments: [{ method: 'upi' }],
              },
              other: {
                name: 'Cards, NetBanking & Wallets',
                instruments: [{ method: 'card' }, { method: 'netbanking' }, { method: 'wallet' }],
              },
            },
            sequence: ['block.upi', 'block.other'],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        handler: async function (response: any) {
          try {
            setCheckoutStatus('verifying_payment');
            setStatusMessage('Verifying payment signature with server...');

            const verifyRes = await fetch('/api/payment/verify-signature', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_subscription_id: response.razorpay_subscription_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                userId: user.id,
                planKey,
                currentExpiresAt: user.expires_at,
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyRes.ok && verifyData.success) {
              const sub = verifyData.subscription;
              const updatedUser = {
                ...user,
                plan: 'pro' as const,
                plan_type: sub.plan_type,
                started_at: sub.started_at,
                expires_at: sub.expires_at,
                next_billing_at: sub.next_billing_at,
                subscription_status: sub.status,
                razorpay_order_id: sub.order_id,
                razorpay_subscription_id: sub.subscription_id,
                razorpay_payment_id: sub.payment_id,
              };

              // Save session & record payment transaction
              await saveLocalSession(updatedUser);
              await recordPaymentTransaction({
                id: 'tx_' + Date.now(),
                user_id: user.id,
                plan_type: sub.plan_type,
                plan_name: initData.planName || `${planKey} Pro Plan`,
                amount: sub.amount,
                currency: sub.currency || 'INR',
                status: 'captured',
                razorpay_payment_id: sub.payment_id,
                razorpay_order_id: sub.order_id,
                razorpay_subscription_id: sub.subscription_id,
                invoice_id: 'INV_' + Date.now().toString(36).toUpperCase(),
                created_at: new Date().toISOString(),
              });

              setCheckoutStatus('success');
              setStatusMessage('Payment Verified! Plan Activated.');
              showToast(`🎉 Success! Your ToolNova ${initData.planName || 'Pro'} plan is now active.`, 'success');

              setTimeout(() => {
                onNavigate('/dashboard');
              }, 1200);
            } else {
              setCheckoutStatus('failed');
              const errText = verifyData.error || 'Payment signature verification failed. Pro access was not activated.';
              setPaymentError(errText);
              showToast(errText, 'error');
            }
          } catch (err: any) {
            setCheckoutStatus('failed');
            const errText = err.message || 'Error verifying payment signature with server.';
            setPaymentError(errText);
            showToast(errText, 'error');
          } finally {
            setLoadingPlan(null);
          }
        },
        prefill: {
          name: user.full_name || 'ToolNova User',
          email: user.email || 'user@example.com',
        },
        notes: {
          planKey,
          userId: user.id,
        },
        theme: {
          color: '#4F46E5',
        },
        modal: {
          backdropclose: false,
          ondismiss: function () {
            setCheckoutStatus('cancelled');
            setPaymentError('Payment checkout was closed before completion. No charge was made.');
            showToast('Payment cancelled.', 'info');
            setLoadingPlan(null);
          },
        },
      };

      if (initData.isSubscription && initData.subscriptionId) {
        options.subscription_id = initData.subscriptionId;
      } else if (initData.orderId) {
        options.order_id = initData.orderId;
        options.amount = initData.amount;
        options.currency = initData.currency || 'INR';
      }

      setCheckoutStatus('processing_payment');
      const rzp = new (window as any).Razorpay(options);

      rzp.on('payment.failed', function (response: any) {
        setCheckoutStatus('failed');
        const desc = response.error?.description || 'Transaction declined by issuer';
        setPaymentError(`Payment failed: ${desc}`);
        showToast(`Payment failed: ${desc}`, 'error');
        setLoadingPlan(null);
      });

      rzp.open();
    } catch (err: any) {
      console.error('Plan selection error:', err);
      setCheckoutStatus('failed');
      const errMsg = err.message || 'Unable to initiate payment process.';
      setPaymentError(errMsg);
      showToast(errMsg, 'error');
      setLoadingPlan(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <span className="px-3.5 py-1 bg-indigo-100 text-indigo-700 text-xs font-bold rounded-full uppercase tracking-wider">
          Official ToolNova Plans
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          Transparent, Affordable Pricing
        </h1>
        <p className="text-slate-600 text-base">
          Use basic tools for free, or choose a Pro pass tailored to your workflow — Weekly, Monthly, or Yearly unlimited access.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-slate-500">
          <span className="px-3 py-1 bg-slate-100 rounded-full border border-slate-200 text-slate-700 flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-indigo-600" /> UPI (GPay, PhonePe, Paytm, BHIM, QR)
          </span>
          <span className="px-3 py-1 bg-slate-100 rounded-full border border-slate-200 text-slate-700">
            Credit & Debit Cards
          </span>
          <span className="px-3 py-1 bg-slate-100 rounded-full border border-slate-200 text-slate-700">
            NetBanking & Wallets
          </span>
        </div>
      </div>

      {/* CHECKOUT STATUS BANNER */}
      {checkoutStatus !== 'idle' && (
        <div className={`max-w-3xl mx-auto p-4 rounded-2xl border flex items-center gap-3 text-sm shadow-sm transition-all ${
          checkoutStatus === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : checkoutStatus === 'failed'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : checkoutStatus === 'cancelled'
            ? 'bg-amber-50 border-amber-200 text-amber-800'
            : 'bg-indigo-50 border-indigo-200 text-indigo-800'
        }`}>
          {checkoutStatus === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          ) : checkoutStatus === 'failed' || checkoutStatus === 'cancelled' ? (
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          ) : (
            <Loader2 className="w-5 h-5 shrink-0 animate-spin text-indigo-600" />
          )}
          <div className="flex-1 font-semibold">{statusMessage || 'Processing checkout...'}</div>
          {(checkoutStatus === 'failed' || checkoutStatus === 'cancelled') && (
            <button
              onClick={() => {
                setCheckoutStatus('idle');
                setPaymentError(null);
              }}
              className="text-xs text-slate-500 hover:text-slate-800 font-bold underline"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {paymentError && checkoutStatus === 'idle' && (
        <div className="max-w-3xl mx-auto bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-2xl flex items-center gap-3 text-sm shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          <div className="flex-1 font-medium">{paymentError}</div>
          <button onClick={() => setPaymentError(null)} className="text-rose-400 hover:text-rose-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4-CARD PRICING GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {/* FREE PLAN */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">FREE</h3>
              <p className="text-xs text-slate-500 mt-1">For basic tools & occasional quick tasks</p>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-slate-900">₹0</span>
              <span className="text-xs font-semibold text-slate-500">/ forever</span>
            </div>

            <ul className="space-y-2.5 pt-4 border-t border-slate-100 text-xs text-slate-700">
              {[
                'Access to all standard free tools',
                'Standard file size limit (25 MB)',
                '10 history logs saved',
                'No credit card required',
              ].map((feat, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => onNavigate('/tools')}
            className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs transition-all cursor-pointer"
          >
            Start Using Free Tools
          </button>
        </div>

        {/* WEEKLY PRO - ₹29 */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-6 relative hover:border-indigo-300 transition-all">
          <div className="space-y-4">
            <div>
              <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-extrabold rounded-full uppercase">
                7-Day Pass
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mt-2">WEEKLY PRO</h3>
              <p className="text-xs text-slate-500 mt-1">7-day full access pass for quick project needs</p>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-slate-900">₹29</span>
              <span className="text-xs font-semibold text-slate-500">/ 7 days</span>
            </div>

            <ul className="space-y-2.5 pt-4 border-t border-slate-100 text-xs text-slate-700">
              {[
                '7 days full Pro features',
                'One-time payment (no recurring charges)',
                'Batch PDF & image operations',
                '200 MB file size limit',
                'Zero ad interruptions',
              ].map((feat, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => handleSelectPlan('WEEKLY')}
            disabled={loadingPlan === 'WEEKLY'}
            className="w-full py-3.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold rounded-xl text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {loadingPlan === 'WEEKLY' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <span>Get Weekly Pass — ₹29</span>
            )}
          </button>
        </div>

        {/* MONTHLY PRO - ₹399 */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-6 relative hover:border-indigo-300 transition-all">
          <div className="space-y-4">
            <div>
              <span className="px-2.5 py-0.5 bg-purple-50 text-purple-700 text-[10px] font-extrabold rounded-full uppercase">
                Flexible Monthly
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mt-2">MONTHLY PRO</h3>
              <p className="text-xs text-slate-500 mt-1">For continuous active creators & power users</p>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-slate-900">₹399</span>
              <span className="text-xs font-semibold text-slate-500">/ month</span>
            </div>

            <ul className="space-y-2.5 pt-4 border-t border-slate-100 text-xs text-slate-700">
              {[
                'Full access to all 55+ tools',
                '30 days subscription access',
                'Batch image & PDF processing',
                '200 MB file size limit',
                'Ad-free workspace',
                'Cancel anytime with 1-click',
              ].map((feat, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => handleSelectPlan('MONTHLY')}
            disabled={loadingPlan === 'MONTHLY'}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl text-xs transition-all shadow flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {loadingPlan === 'MONTHLY' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <span>Get Monthly Pro — ₹399/mo</span>
            )}
          </button>
        </div>

        {/* YEARLY PRO - ₹2,999 (BEST VALUE) */}
        <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl flex flex-col justify-between space-y-6 relative border-2 border-indigo-500">
          <div className="absolute -top-3.5 right-6 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-widest shadow-md flex items-center gap-1">
            <Sparkles className="w-3 h-3 fill-slate-950" /> BEST VALUE
          </div>

          <div className="space-y-4">
            <div>
              <span className="px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 text-[10px] font-extrabold rounded-full uppercase">
                Save ~37% Annually
              </span>
              <h3 className="text-lg font-extrabold text-white mt-2">YEARLY PRO</h3>
              <p className="text-xs text-slate-400 mt-1">Maximum savings for serious full-year use</p>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-white">₹2,999</span>
              <span className="text-xs font-semibold text-slate-400">/ year</span>
            </div>

            <ul className="space-y-2.5 pt-4 border-t border-slate-800 text-xs text-slate-300">
              {[
                'All Monthly Pro features included',
                '₹2,999 / year (~₹249/mo equivalent)',
                'Priority processing speed',
                '200 MB file limit & full history',
                'Zero ads across platform',
                'Priority customer support',
              ].map((feat, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => handleSelectPlan('YEARLY')}
            disabled={loadingPlan === 'YEARLY'}
            className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold rounded-xl text-xs transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {loadingPlan === 'YEARLY' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <span>Get Yearly Pro — ₹2,999/yr</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
