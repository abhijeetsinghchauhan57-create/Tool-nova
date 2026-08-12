import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootElement = document.getElementById('root');

if (rootElement) {
  try {
    createRoot(rootElement).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  } catch (error) {
    console.error('Failed to mount React application:', error);
    rootElement.innerHTML = `
      <div style="padding: 2rem; font-family: system-ui, sans-serif; text-align: center; max-w: 500px; margin: 4rem auto;">
        <h2 style="color: #1e293b; font-size: 1.5rem; font-weight: 700; margin-bottom: 0.5rem;">ToolNova Application</h2>
        <p style="color: #64748b; font-size: 0.875rem; margin-bottom: 1.5rem;">An unexpected startup issue occurred. Please click below to refresh.</p>
        <button onclick="window.location.reload()" style="padding: 0.625rem 1.25rem; border-radius: 0.5rem; background: #4f46e5; color: white; border: none; font-weight: 600; cursor: pointer;">Reload Application</button>
      </div>
    `;
  }
}
