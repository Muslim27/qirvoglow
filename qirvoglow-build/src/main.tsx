import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

/* v55 videofix: long-press must not select text / open Copy toolbar
   (Sheikh video 2026-12-21). Inputs keep normal editing. */
document.addEventListener('contextmenu', (e) => {
  const el = e.target as HTMLElement | null;
  if (el && el.closest('input, textarea, [contenteditable="true"]')) return;
  e.preventDefault();
});
document.addEventListener('selectstart', (e) => {
  const el = e.target as HTMLElement | null;
  if (el && el.closest('input, textarea, [contenteditable="true"]')) return;
  e.preventDefault();
});

/* Lets :active press feedback show at the instant of touch in WebView. */
document.addEventListener('touchstart', () => {}, { passive: true });

createRoot(document.getElementById('root')!).render(<App />);

/* scroll class toggling removed 2026-12-22: repaint on scroll start/stop caused ghosting */
