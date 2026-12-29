import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { SITE, seo } from './seo';

/** Le catalogue des montres, en un seul fichier à l'adresse fixe /catalogue.txt. */
const text = () => ['montres', 'lignes', 'autres'].map((n) => readFileSync(`src/data/${n}.txt`, 'utf8')).join('\f');
const stock = (): Plugin => ({ name: 'catalogue', configureServer: (s) => { s.middlewares.use('/catalogue.txt', (_, r) => { r.setHeader('Content-Type', 'text/plain; charset=utf-8'); r.end(text()); }); }, generateBundle() { this.emitFile({ type: 'asset', fileName: 'catalogue.txt', source: text() }); } });

export default defineConfig({ plugins: [react(), stock(), seo()], define: { __SITE__: JSON.stringify(SITE) } });
