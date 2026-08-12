import React, { useState, useEffect } from 'react';
import { ToastProvider } from './components/Toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';

import { HomePage } from './components/HomePage';
import { AllToolsPage } from './components/AllToolsPage';
import { ToolPageDispatcher } from './components/ToolPageDispatcher';
import { AuthPage } from './components/AuthPage';
import { DashboardPage } from './components/DashboardPage';
import { PricingPage } from './components/PricingPage';
import { AdminPage } from './components/AdminPage';
import { ContactPage, PrivacyPage, TermsPage, FaqPage } from './components/LegalPages';
import { NotFoundPage } from './components/NotFoundPage';

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname || '/');
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (route: string) => {
    window.history.pushState({}, '', route);
    setCurrentPath(route.split('?')[0]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Parse path
  const pathParts = currentPath.split('/').filter(Boolean);

  const renderContent = () => {
    if (currentPath === '/' || currentPath === '') {
      return <HomePage onNavigate={navigate} onOpenSearch={() => setSearchModalOpen(true)} />;
    }

    if (currentPath === '/tools') {
      const urlParams = new URLSearchParams(window.location.search);
      const cat = urlParams.get('category') || undefined;
      const search = urlParams.get('search') || undefined;
      return <AllToolsPage onNavigate={navigate} initialCategory={cat} initialSearch={search} />;
    }

    if (pathParts[0] === 'tools' && pathParts[1]) {
      return <ToolPageDispatcher slug={pathParts[1]} onNavigate={navigate} />;
    }

    if (currentPath === '/login') return <AuthPage mode="login" onNavigate={navigate} />;
    if (currentPath === '/signup') return <AuthPage mode="signup" onNavigate={navigate} />;
    if (currentPath === '/dashboard') return <DashboardPage onNavigate={navigate} />;
    if (currentPath === '/pricing') return <PricingPage onNavigate={navigate} />;
    if (currentPath === '/admin') return <AdminPage onNavigate={navigate} />;
    if (currentPath === '/contact') return <ContactPage onNavigate={navigate} />;
    if (currentPath === '/privacy') return <PrivacyPage />;
    if (currentPath === '/terms') return <TermsPage />;
    if (currentPath === '/faq') return <FaqPage />;

    return <NotFoundPage onNavigate={navigate} />;
  };

  return (
    <ErrorBoundary>
      <ToastProvider>
        <div className="min-h-screen flex flex-col bg-slate-50/50 text-slate-800 antialiased selection:bg-indigo-500 selection:text-white">
          <Navbar
            currentRoute={currentPath}
            onNavigate={navigate}
            onOpenSearch={() => setSearchModalOpen(true)}
          />

          <main className="flex-1">{renderContent()}</main>

          <Footer onNavigate={navigate} />

          <SearchModal
            isOpen={searchModalOpen}
            onClose={() => setSearchModalOpen(false)}
            onSelectTool={(slug) => navigate(`/tools/${slug}`)}
          />
        </div>
      </ToastProvider>
    </ErrorBoundary>
  );
}
