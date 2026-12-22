import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { enableSoundsOnFirstTouch } from '@/utils/sounds';

import { router } from './router';
import { registerServiceWorker } from './service-worker';
import './styles/app.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found.');

enableSoundsOnFirstTouch();
registerServiceWorker();

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
