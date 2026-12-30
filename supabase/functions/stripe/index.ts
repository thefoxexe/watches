import { make } from './core.ts';
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };
const get = (k: string, d = '') => (Deno.env.get(k) ?? d).trim();
Deno.serve(make({ base: get('SUPABASE_URL'), service: get('SUPABASE_SERVICE_ROLE_KEY'), key: get('STRIPE_SECRET_KEY'), site: 'https://www.10-10.watch', api: 'https://api.stripe.com' }));
