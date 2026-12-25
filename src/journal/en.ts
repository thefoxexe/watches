import { sorted } from '../lib/journal';
import { ART } from './photos';
export default sorted(import.meta.glob<string>('./en/*.md', { query: '?raw', import: 'default', eager: true }), ART);
