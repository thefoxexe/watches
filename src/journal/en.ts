import { sorted } from '../lib/journal';
export default sorted(import.meta.glob<string>('./en/*.md', { query: '?raw', import: 'default', eager: true }));
