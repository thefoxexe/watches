import { sorted } from '../lib/journal';
export default sorted(import.meta.glob<string>('./de/*.md', { query: '?raw', import: 'default', eager: true }));
