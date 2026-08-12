import React, { useState } from 'react';
import { QrCode, Download, Wifi, Link, AlignLeft, Mail, Phone, Copy, Check } from 'lucide-react';
import { useToast } from '../Toast';
import { recordToolUsage } from '../../lib/supabase';

// Helper component to render QR code using quickchart api or canvas
const QrDisplay: React.FC<{ data: string; title: string }> = ({ data, title }) => {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(data)}`;

  const handleDownload = async () => {
    try {
      const resp = await fetch(qrUrl);
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `QR_${title.replace(/\s+/g, '_')}.png`;
      link.click();
      showToast('Downloaded QR Code!', 'success');
    } catch {
      showToast('Failed to download QR image.', 'error');
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center space-y-4 shadow-sm">
      <div className="p-4 bg-slate-50 rounded-2xl inline-block border border-slate-200">
        <img src={qrUrl} alt="Generated QR Code" className="w-48 h-48 mx-auto" />
      </div>
      <p className="text-xs font-mono text-slate-500 truncate max-w-xs mx-auto">{data}</p>
      <button
        onClick={handleDownload}
        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow inline-flex items-center gap-2"
      >
        <Download className="w-4 h-4" /> Download High-Res QR Code
      </button>
    </div>
  );
};

// ============================================================================
// 1. QR CODE GENERATOR TOOL
// ============================================================================
export const QrCodeGeneratorTool: React.FC = () => {
  const [text, setText] = useState('https://toolnova.app');

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <label className="text-xs font-bold text-slate-700 block">Website URL or Content</label>
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            recordToolUsage('qr-code-generator', 'QR Code Generator', 'Typing');
          }}
          placeholder="Enter website, text, or content..."
          className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm"
        />
      </div>

      {text && <QrDisplay data={text} title="Custom_QR" />}
    </div>
  );
};

// ============================================================================
// 2. WIFI QR GENERATOR TOOL
// ============================================================================
export const WifiQrGeneratorTool: React.FC = () => {
  const [ssid, setSsid] = useState('MyHomeWiFi');
  const [password, setPassword] = useState('secret123');
  const [encryption, setEncryption] = useState('WPA');

  const wifiString = `WIFI:T:${encryption};S:${ssid};P:${password};;`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Network Name (SSID)</label>
          <input type="text" value={ssid} onChange={(e) => setSsid(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Password</label>
          <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Security Type</label>
          <select value={encryption} onChange={(e) => setEncryption(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm bg-white">
            <option value="WPA">WPA / WPA2 / WPA3</option>
            <option value="WEP">WEP</option>
            <option value="nopass">None (Open)</option>
          </select>
        </div>
      </div>

      {ssid && <QrDisplay data={wifiString} title={`WiFi_${ssid}`} />}
    </div>
  );
};

// ============================================================================
// 3. URL QR GENERATOR TOOL
// ============================================================================
export const UrlQrGeneratorTool: React.FC = () => {
  const [url, setUrl] = useState('https://toolnova.app');

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <label className="text-xs font-bold text-slate-700 block">Website Link URL</label>
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm" />
      </div>

      {url && <QrDisplay data={url} title="URL_QR" />}
    </div>
  );
};

// ============================================================================
// 4. TEXT QR GENERATOR TOOL
// ============================================================================
export const TextQrGeneratorTool: React.FC = () => {
  const [text, setText] = useState('Hello World!');

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <label className="text-xs font-bold text-slate-700 block">Text Note or Content</label>
        <textarea value={text} onChange={(e) => setText(e.target.value)} className="w-full h-32 p-4 rounded-xl border border-slate-300 text-sm" />
      </div>

      {text && <QrDisplay data={text} title="Text_QR" />}
    </div>
  );
};

// ============================================================================
// 5. EMAIL QR GENERATOR TOOL
// ============================================================================
export const EmailQrGeneratorTool: React.FC = () => {
  const [email, setEmail] = useState('support@toolnova.app');
  const [subject, setSubject] = useState('Inquiry');
  const [body, setBody] = useState('Hello Team,');

  const mailtoStr = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Recipient Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Subject</label>
          <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm" />
        </div>
      </div>

      {email && <QrDisplay data={mailtoStr} title="Email_QR" />}
    </div>
  );
};

// ============================================================================
// 6. PHONE QR GENERATOR TOOL
// ============================================================================
export const PhoneQrGeneratorTool: React.FC = () => {
  const [phone, setPhone] = useState('+1234567890');

  const telStr = `tel:${phone}`;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <label className="text-xs font-bold text-slate-700 block">Phone Number</label>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm" />
      </div>

      {phone && <QrDisplay data={telStr} title="Phone_QR" />}
    </div>
  );
};
