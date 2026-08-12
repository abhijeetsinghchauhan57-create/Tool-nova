import React from 'react';
import { AlertCircle, Home, Wrench } from 'lucide-react';

interface NotFoundPageProps {
  onNavigate: (route: string) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6">
      <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm border border-indigo-100">
        <AlertCircle className="w-10 h-10" />
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-slate-900">Oops! This tool doesn't exist.</h1>
        <p className="text-slate-600 text-sm">
          The page or online tool standard you are looking for might have been moved or does not exist.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <button
          onClick={() => onNavigate('/')}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm shadow-md transition-all flex items-center gap-2"
        >
          <Home className="w-4 h-4" />
          Go Home
        </button>
        <button
          onClick={() => onNavigate('/tools')}
          className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-sm transition-all flex items-center gap-2"
        >
          <Wrench className="w-4 h-4" />
          Explore Tools
        </button>
      </div>
    </div>
  );
};
