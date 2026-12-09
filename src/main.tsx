import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { theme } from './theme';

// Salurkan nilai tema ke CSS
const root = document.documentElement.style;
root.setProperty('--font', theme.font);
root.setProperty('--primary', theme.primary);
root.setProperty('--primary-deep', theme.primaryDeep);
root.setProperty('--primary-text', theme.primaryText);
root.setProperty('--primary-soft', theme.primarySoft);
root.setProperty('--text', theme.text);
root.setProperty('--muted', theme.textMuted);
root.setProperty('--surface', theme.surface);
root.setProperty('--bg', theme.background);
root.setProperty('--border', theme.border);
root.setProperty('--danger', theme.danger);
root.setProperty('--warning', theme.warning);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
