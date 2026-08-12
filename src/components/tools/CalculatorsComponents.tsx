import React, { useState } from 'react';
import { Calculator, Calendar, Percent, DollarSign, Activity, Clock, ArrowRightLeft, TrendingUp, Tag, ShieldAlert } from 'lucide-react';
import { useToast } from '../Toast';
import { recordToolUsage } from '../../lib/supabase';

// ============================================================================
// 1. PERCENTAGE CALCULATOR TOOL
// ============================================================================
export const PercentageCalculatorTool: React.FC = () => {
  const [val1, setVal1] = useState<number>(20);
  const [val2, setVal2] = useState<number>(500);

  const res1 = ((val1 / 100) * val2).toFixed(2);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <h3 className="font-bold text-slate-800 text-sm">Calculate X% of Y</h3>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-slate-600">What is</span>
          <input
            type="number"
            value={val1}
            onChange={(e) => setVal1(Number(e.target.value))}
            className="w-28 px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm text-indigo-600"
          />
          <span className="text-sm font-semibold text-slate-600">% of</span>
          <input
            type="number"
            value={val2}
            onChange={(e) => setVal2(Number(e.target.value))}
            className="w-32 px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm text-slate-800"
          />
          <span className="text-sm font-semibold text-slate-600">=</span>
          <span className="text-2xl font-black text-emerald-600 bg-emerald-50 px-4 py-1.5 rounded-xl border border-emerald-200">
            {res1}
          </span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. AGE CALCULATOR TOOL
// ============================================================================
export const AgeCalculatorTool: React.FC = () => {
  const [birthDate, setBirthDate] = useState<string>('2000-01-01');
  const [targetDate, setTargetDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const getAge = () => {
    if (!birthDate || !targetDate) return null;
    const b = new Date(birthDate);
    const t = new Date(targetDate);

    let years = t.getFullYear() - b.getFullYear();
    let months = t.getMonth() - b.getMonth();
    let days = t.getDate() - b.getDate();

    if (days < 0) {
      months--;
      const lastMonth = new Date(t.getFullYear(), t.getMonth(), 0);
      days += lastMonth.getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }

    const diffMs = Math.abs(t.getTime() - b.getTime());
    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const totalHours = totalDays * 24;

    return { years, months, days, totalDays, totalHours };
  };

  const ageInfo = getAge();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Date of Birth</label>
          <input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm text-slate-800"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Age as of Date</label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm text-slate-800"
          />
        </div>
      </div>

      {ageInfo && (
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 text-white p-6 rounded-2xl shadow-md space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">Exact Chronological Age</p>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm">
              <p className="text-3xl font-black">{ageInfo.years}</p>
              <p className="text-xs mt-1 text-indigo-100">Years</p>
            </div>
            <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm">
              <p className="text-3xl font-black">{ageInfo.months}</p>
              <p className="text-xs mt-1 text-indigo-100">Months</p>
            </div>
            <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm">
              <p className="text-3xl font-black">{ageInfo.days}</p>
              <p className="text-xs mt-1 text-indigo-100">Days</p>
            </div>
          </div>
          <p className="text-xs text-indigo-200 text-center">
            Total Lived: <b>{ageInfo.totalDays.toLocaleString()}</b> days ({ageInfo.totalHours.toLocaleString()} hours)
          </p>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. GST CALCULATOR TOOL
// ============================================================================
export const GstCalculatorTool: React.FC = () => {
  const [amount, setAmount] = useState<number>(10000);
  const [gstRate, setGstRate] = useState<number>(18);
  const [type, setType] = useState<'exclusive' | 'inclusive'>('exclusive');

  let gstAmount = 0;
  let totalAmount = 0;
  let netAmount = 0;

  if (type === 'exclusive') {
    gstAmount = (amount * gstRate) / 100;
    totalAmount = amount + gstAmount;
    netAmount = amount;
  } else {
    netAmount = (amount * 100) / (100 + gstRate);
    gstAmount = amount - netAmount;
    totalAmount = amount;
  }

  const cgst = gstAmount / 2;
  const sgst = gstAmount / 2;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Base / Total Amount (₹)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">GST Tax Rate (%)</label>
            <select
              value={gstRate}
              onChange={(e) => setGstRate(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm bg-white"
            >
              {[5, 12, 18, 28].map((r) => (
                <option key={r} value={r}>
                  {r}% GST Standard
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Calculation Type</label>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setType('exclusive')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  type === 'exclusive' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                Exclusive
              </button>
              <button
                onClick={() => setType('inclusive')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  type === 'inclusive' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                Inclusive
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
          <p className="text-xs text-slate-500 font-semibold">Net Amount</p>
          <p className="text-xl font-bold text-slate-800 mt-1">₹{netAmount.toFixed(2)}</p>
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
          <p className="text-xs text-slate-500 font-semibold">CGST ({gstRate / 2}%)</p>
          <p className="text-xl font-bold text-indigo-600 mt-1">₹{cgst.toFixed(2)}</p>
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
          <p className="text-xs text-slate-500 font-semibold">SGST ({gstRate / 2}%)</p>
          <p className="text-xl font-bold text-indigo-600 mt-1">₹{sgst.toFixed(2)}</p>
        </div>
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 text-center">
          <p className="text-xs text-emerald-700 font-semibold">Total Payable</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">₹{totalAmount.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. EMI CALCULATOR TOOL
// ============================================================================
export const EmiCalculatorTool: React.FC = () => {
  const [p, setP] = useState<number>(500000); // Principal
  const [r, setR] = useState<number>(8.5); // Rate
  const [n, setN] = useState<number>(5); // Years

  const monthlyRate = r / (12 * 100);
  const totalMonths = n * 12;

  const emi = (p * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) / (Math.pow(1 + monthlyRate, totalMonths) - 1);
  const totalPayment = emi * totalMonths;
  const totalInterest = totalPayment - p;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Loan Amount (₹)</label>
            <input
              type="number"
              value={p}
              onChange={(e) => setP(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Interest Rate (% p.a.)</label>
            <input
              type="number"
              step="0.1"
              value={r}
              onChange={(e) => setR(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Tenure (Years)</label>
            <input
              type="number"
              value={n}
              onChange={(e) => setN(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-indigo-50 p-5 rounded-2xl border border-indigo-200 text-center">
          <p className="text-xs text-indigo-700 font-bold uppercase tracking-wider">Monthly Loan EMI</p>
          <p className="text-3xl font-black text-indigo-800 mt-1">₹{Math.round(emi).toLocaleString()}</p>
        </div>
        <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200 text-center">
          <p className="text-xs text-amber-700 font-bold uppercase tracking-wider">Total Interest Payable</p>
          <p className="text-2xl font-extrabold text-amber-800 mt-1">₹{Math.round(totalInterest).toLocaleString()}</p>
        </div>
        <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-200 text-center">
          <p className="text-xs text-emerald-700 font-bold uppercase tracking-wider">Total Amount Paid</p>
          <p className="text-2xl font-extrabold text-emerald-800 mt-1">₹{Math.round(totalPayment).toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. DISCOUNT CALCULATOR TOOL
// ============================================================================
export const DiscountCalculatorTool: React.FC = () => {
  const [originalPrice, setOriginalPrice] = useState<number>(2000);
  const [discountPercent, setDiscountPercent] = useState<number>(25);

  const savings = (originalPrice * discountPercent) / 100;
  const finalPrice = originalPrice - savings;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Original Price (₹)</label>
          <input
            type="number"
            value={originalPrice}
            onChange={(e) => setOriginalPrice(Number(e.target.value))}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Discount (%)</label>
          <input
            type="number"
            value={discountPercent}
            onChange={(e) => setDiscountPercent(Number(e.target.value))}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm text-rose-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-200 text-center">
          <p className="text-xs text-emerald-700 font-bold uppercase">Final Discounted Price</p>
          <p className="text-3xl font-black text-emerald-800 mt-1">₹{finalPrice.toFixed(2)}</p>
        </div>
        <div className="bg-rose-50 p-5 rounded-2xl border border-rose-200 text-center">
          <p className="text-xs text-rose-700 font-bold uppercase">Total Money Saved</p>
          <p className="text-3xl font-black text-rose-800 mt-1">₹{savings.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. PROFIT LOSS CALCULATOR TOOL
// ============================================================================
export const ProfitLossCalculatorTool: React.FC = () => {
  const [costPrice, setCostPrice] = useState<number>(1000);
  const [sellingPrice, setSellingPrice] = useState<number>(1250);

  const diff = sellingPrice - costPrice;
  const isProfit = diff >= 0;
  const percentage = costPrice > 0 ? (Math.abs(diff) / costPrice) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Cost Price (CP ₹)</label>
          <input
            type="number"
            value={costPrice}
            onChange={(e) => setCostPrice(Number(e.target.value))}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Selling Price (SP ₹)</label>
          <input
            type="number"
            value={sellingPrice}
            onChange={(e) => setSellingPrice(Number(e.target.value))}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm"
          />
        </div>
      </div>

      <div className={`p-6 rounded-2xl border text-center ${isProfit ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
        <p className={`text-xs font-bold uppercase tracking-wider ${isProfit ? 'text-emerald-700' : 'text-red-700'}`}>
          {isProfit ? 'Net Profit' : 'Net Loss'}
        </p>
        <p className={`text-3xl font-black mt-1 ${isProfit ? 'text-emerald-800' : 'text-red-800'}`}>
          ₹{Math.abs(diff).toFixed(2)} ({percentage.toFixed(2)}%)
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// 7. SIMPLE INTEREST CALCULATOR TOOL
// ============================================================================
export const SimpleInterestCalculatorTool: React.FC = () => {
  const [p, setP] = useState<number>(100000);
  const [r, setR] = useState<number>(7);
  const [t, setT] = useState<number>(3);

  const interest = (p * r * t) / 100;
  const total = p + interest;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Principal Amount (₹)</label>
          <input type="number" value={p} onChange={(e) => setP(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Annual Interest Rate (%)</label>
          <input type="number" step="0.1" value={r} onChange={(e) => setR(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Time Period (Years)</label>
          <input type="number" value={t} onChange={(e) => setT(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200 text-center">
          <p className="text-xs text-amber-700 font-bold uppercase">Simple Interest Earned</p>
          <p className="text-3xl font-black text-amber-800 mt-1">₹{interest.toLocaleString()}</p>
        </div>
        <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-200 text-center">
          <p className="text-xs text-emerald-700 font-bold uppercase">Total Maturity Amount</p>
          <p className="text-3xl font-black text-emerald-800 mt-1">₹{total.toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 8. COMPOUND INTEREST CALCULATOR TOOL
// ============================================================================
export const CompoundInterestCalculatorTool: React.FC = () => {
  const [p, setP] = useState<number>(100000);
  const [r, setR] = useState<number>(8);
  const [t, setT] = useState<number>(5);
  const [freq, setFreq] = useState<number>(12); // monthly

  const total = p * Math.pow(1 + r / (100 * freq), freq * t);
  const interest = total - p;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Principal (₹)</label>
          <input type="number" value={p} onChange={(e) => setP(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Annual Rate (%)</label>
          <input type="number" step="0.1" value={r} onChange={(e) => setR(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Tenure (Years)</label>
          <input type="number" value={t} onChange={(e) => setT(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Compounding Frequency</label>
          <select value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm bg-white">
            <option value={12}>Monthly</option>
            <option value={4}>Quarterly</option>
            <option value={1}>Annually</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-indigo-50 p-5 rounded-2xl border border-indigo-200 text-center">
          <p className="text-xs text-indigo-700 font-bold uppercase">Compound Interest</p>
          <p className="text-3xl font-black text-indigo-800 mt-1">₹{Math.round(interest).toLocaleString()}</p>
        </div>
        <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-200 text-center">
          <p className="text-xs text-emerald-700 font-bold uppercase">Future Value</p>
          <p className="text-3xl font-black text-emerald-800 mt-1">₹{Math.round(total).toLocaleString()}</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 9. BMI CALCULATOR TOOL
// ============================================================================
export const BmiCalculatorTool: React.FC = () => {
  const [weightKg, setWeightKg] = useState<number>(70);
  const [heightCm, setHeightCm] = useState<number>(175);

  const bmi = heightCm > 0 ? (weightKg / Math.pow(heightCm / 100, 2)).toFixed(1) : '0';
  const score = parseFloat(bmi);

  let category = 'Normal weight';
  let color = 'text-emerald-600 bg-emerald-50 border-emerald-200';
  if (score < 18.5) {
    category = 'Underweight';
    color = 'text-amber-600 bg-amber-50 border-amber-200';
  } else if (score >= 25 && score < 29.9) {
    category = 'Overweight';
    color = 'text-orange-600 bg-orange-50 border-orange-200';
  } else if (score >= 30) {
    category = 'Obese';
    color = 'text-red-600 bg-red-50 border-red-200';
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Weight (kg)</label>
          <input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Height (cm)</label>
          <input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
      </div>

      <div className={`p-6 rounded-2xl border text-center ${color}`}>
        <p className="text-xs font-bold uppercase tracking-wider">Your Body Mass Index (BMI)</p>
        <p className="text-4xl font-black mt-1">{bmi}</p>
        <p className="text-sm font-extrabold mt-2 uppercase">{category}</p>
      </div>
    </div>
  );
};

// ============================================================================
// 10. DATE DIFFERENCE CALCULATOR TOOL
// ============================================================================
export const DateDifferenceCalculatorTool: React.FC = () => {
  const [d1, setD1] = useState<string>('2026-01-01');
  const [d2, setD2] = useState<string>(new Date().toISOString().split('T')[0]);

  const date1 = new Date(d1);
  const date2 = new Date(d2);
  const diffDays = Math.abs(Math.floor((date2.getTime() - date1.getTime()) / (1000 * 60 * 60 * 24)));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Start Date</label>
          <input type="date" value={d1} onChange={(e) => setD1(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">End Date</label>
          <input type="date" value={d2} onChange={(e) => setD2(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
      </div>

      <div className="bg-indigo-50 border border-indigo-200 p-6 rounded-2xl text-center">
        <p className="text-xs text-indigo-700 font-bold uppercase">Time Duration Difference</p>
        <p className="text-4xl font-black text-indigo-900 mt-1">{diffDays.toLocaleString()} Days</p>
        <p className="text-xs text-indigo-600 font-semibold mt-1">({(diffDays / 7).toFixed(1)} Weeks)</p>
      </div>
    </div>
  );
};

// ============================================================================
// 11. TIME CALCULATOR TOOL
// ============================================================================
export const TimeCalculatorTool: React.FC = () => {
  const [h1, setH1] = useState<number>(2);
  const [m1, setM1] = useState<number>(45);
  const [h2, setH2] = useState<number>(3);
  const [m2, setM2] = useState<number>(30);

  const totalMin = h1 * 60 + m1 + h2 * 60 + m2;
  const resH = Math.floor(totalMin / 60);
  const resM = totalMin % 60;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Hours 1</label>
          <input type="number" value={h1} onChange={(e) => setH1(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Mins 1</label>
          <input type="number" value={m1} onChange={(e) => setM1(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Hours 2</label>
          <input type="number" value={h2} onChange={(e) => setH2(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Mins 2</label>
          <input type="number" value={m2} onChange={(e) => setM2(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center">
        <p className="text-xs text-emerald-700 font-bold uppercase">Combined Duration</p>
        <p className="text-3xl font-black text-emerald-800 mt-1">
          {resH} Hours {resM} Minutes
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// 12. UNIT CONVERTER TOOL
// ============================================================================
export const UnitConverterTool: React.FC = () => {
  const [val, setVal] = useState<number>(1);
  const [cat, setCat] = useState<'length' | 'weight' | 'temp'>('length');

  let result = '';
  if (cat === 'length') {
    result = `${val} Meters = ${(val * 3.28084).toFixed(2)} Feet = ${(val * 39.3701).toFixed(2)} Inches`;
  } else if (cat === 'weight') {
    result = `${val} Kilograms = ${(val * 2.20462).toFixed(2)} Pounds = ${(val * 35.274).toFixed(2)} Ounces`;
  } else {
    result = `${val}°C = ${((val * 9) / 5 + 32).toFixed(1)}°F = ${(val + 273.15).toFixed(2)} K`;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Unit Category</label>
            <select value={cat} onChange={(e) => setCat(e.target.value as any)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm bg-white">
              <option value="length">Length (Meters ↔ Feet ↔ Inches)</option>
              <option value="weight">Weight (Kg ↔ Pounds ↔ Ounces)</option>
              <option value="temp">Temperature (°C ↔ °F ↔ Kelvin)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Value to Convert</label>
            <input type="number" value={val} onChange={(e) => setVal(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
          </div>
        </div>
      </div>

      <div className="bg-indigo-50 border border-indigo-200 p-6 rounded-2xl text-center">
        <p className="text-xs text-indigo-700 font-bold uppercase">Conversion Results</p>
        <p className="text-xl font-bold text-indigo-900 mt-2">{result}</p>
      </div>
    </div>
  );
};
