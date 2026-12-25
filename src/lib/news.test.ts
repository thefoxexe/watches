import { expect, it } from 'vitest';
import { news, type News } from '../../supabase/functions/mail/news';

const base = 'https://exemple.supabase.co', j: News = { kind: 'activite', member: 'm', to: 'x', handle: 'lea', lang: 'fr', token: '11111111-1111-4111-8111-111111111111',
  items: [{ kind: 'comment', n: 1, actor: 'marc', post: 'p1', thread: null, brand: null, photo: 'a b/"x.jpg', said: '<img src=x onerror=alert(1)>' }, { kind: 'like', n: 4, actor: 'ana', post: 'p1', thread: null, brand: null, photo: null, said: null }] };
it('échappe ce que les membres écrivent, et regroupe', () => {
  const m = news(j, base); expect(m.html).not.toContain('<img src=x'); expect(m.html).not.toContain('"x.jpg'); expect(m.subject).toBe('@marc a commenté votre photo'); expect(m.text).toContain('@ana et 3 autres aiment votre photo');
});
it.each(['fr', 'en', 'de', 'it'])('mails complets et désinscription : %s', (lang) => {
  const w = news({ ...j, kind: 'semaine', lang, best: [{ id: 'a', photo: 'site/x.jpg', actor: 'ana', what: 'Omega Speedmaster' }], talk: [{ id: 't', title: 'Un <sujet>', n: 1 }], likes: 1, fans: 2 }, base), a = news({ ...j, lang }, base);
  for (const m of [w, a]) { expect(m.html + m.text + m.subject).not.toMatch(/undefined|\{\d\}/); expect(m.text).toContain('/desabonner?t='); expect(m.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click'); }
  expect(w.headers['List-Unsubscribe']).toContain('q=semaine');
});
