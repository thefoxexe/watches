import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { SITE, seo } from './seo';

export default defineConfig({ plugins: [react(), seo()], define: { __SITE__: JSON.stringify(SITE) } });
