import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setApiBase } from '@therapy-sim/engine';
import App from './ui/App';
import './ui/styles.css';

// Same origin as the page: the dev server hosts both.
setApiBase('');

const root = document.getElementById('root');
if (!root) throw new Error('missing #root');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
