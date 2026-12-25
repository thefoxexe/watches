import { sorted } from '../lib/journal';
import { ART } from './photos';
export default sorted(import.meta.glob<string>('./de/*.md', { query: '?raw', import: 'default', eager: true }), ART);
