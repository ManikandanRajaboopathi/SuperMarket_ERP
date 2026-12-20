import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/variables.css';
import './styles/custom.css';
import './styles/responsive.css';
import { App } from './App';
import { installDemoData } from './services/demoDataService';

// Explicit development-only opt-in; never exposed in production builds.
if (import.meta.env.DEV) {
  (window as unknown as { __yaazhiSeedDemo?: typeof installDemoData }).__yaazhiSeedDemo =
    installDemoData;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
