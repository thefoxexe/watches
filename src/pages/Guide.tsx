import { useEffect, useState, type MouseEvent } from 'react';
import { first, go, useHead } from '../lib/app';
import { tr } from '../lib/i18n';
import { Missing, Wait } from '../ui';
import { Invite } from '../join';

/** Glossaire, calibres, diamètres, pays, aide, plan du site : ces pages sont écrites d'avance en HTML (seo.ts), on les affiche telles quelles. */
export function Guide() {
  const [p, set] = useState<{ title?: string; text?: string; html?: string; bad?: boolean }>(() => first() ?? {});
  useEffect(() => {
    if (p.html) return; let on = true;
    fetch(location.pathname).then(async (r) => { const d = new DOMParser().parseFromString(await r.text(), 'text/html'), m = d.querySelector('#root main'); if (on) set(r.ok && m ? { title: d.title, text: d.querySelector('meta[name=description]')?.getAttribute('content') ?? '', html: m.innerHTML } : { bad: true }); }, () => on && set({ bad: true }));
    return () => { on = false; };
  }, []); // eslint-disable-line
  useHead(p.title, p.text);
  const map = location.pathname.endsWith('/plan-du-site');
  return p.bad ? <Missing what={tr('Cette page')} /> : p.html ? <><div className="wrap page prose plain guide" onClick={click} dangerouslySetInnerHTML={{ __html: p.html }} />{!map && <div className="wrap"><Invite /></div>}</> : <Wait />;
}
const click = (e: MouseEvent) => { const h = (e.target as HTMLElement).closest('a')?.getAttribute('href'); if (h?.[0] === '/' && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) { e.preventDefault(); go(h); } };
/** Une fiche ou un salon a aussi un texte écrit d'avance (les parties « data-plus » de seo.ts). On le garde à l'écran : le lecteur et Google lisent la même page. */
const parts = new Map<string, Promise<string[]>>(), cut = (html: string) => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('[data-plus]')].map((x) => x.innerHTML);
export function Plus({ n }: { n: number }) {
  const [all, set] = useState<string[]>(() => cut(first()?.html ?? '')), path = location.pathname;
  useEffect(() => {
    if (all.length) return; let on = true;
    if (!parts.has(path)) parts.set(path, fetch(path).then(async (r) => (r.ok ? cut(await r.text()) : [])).catch(() => []));
    void parts.get(path)!.then((x) => on && set(x)); return () => { on = false; };
  }, [path]); // eslint-disable-line
  return all[n] ? <section className="prose plain lore" onClick={click} dangerouslySetInnerHTML={{ __html: all[n] }} /> : null;
}
