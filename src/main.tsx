import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import '@fontsource-variable/inter';
import './index.css';
import { createQueryClient } from './api/queryClient';
import { router } from './router';

// Only Chromium renders SVG filters in backdrop-filter; elsewhere url() would
// drop the blur too. userAgentData is a Chromium-only API, so it gates the
// refraction layer of the glass utility (src/index.css).
if ('userAgentData' in navigator) {
	document.documentElement.classList.add('liquid-refraction');
}

const queryClient = createQueryClient();

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>
	</StrictMode>,
);
