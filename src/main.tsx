import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from '~/App';
import { loadQueue } from '~/db/queue';
import { notify } from '~/store/runtime';
import '@fontsource-variable/dm-sans/index.css';
import 'video.js/dist/video-js.css';
import '~/assets/style/main.scss';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

await loadQueue((message) => notify(message, 'warning', 'storage'));
createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient()}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
