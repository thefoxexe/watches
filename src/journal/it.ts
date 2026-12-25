import { sorted } from '../lib/journal';
export default sorted(import.meta.glob<string>('./it/*.md', { query: '?raw', import: 'default', eager: true }));
