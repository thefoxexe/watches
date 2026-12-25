import { useEffect, useState, type MouseEvent } from 'react';
import { first, go, useHead } from '../lib/app';
import { tr } from '../lib/i18n';
import { Missing, Wait } from '../ui';

/** Glossaire, calibres, diamètres, pays, aide, plan du site : ces pages sont écrites d'avance en HTML (seo.ts), on les affiche telles quelles. */
export function Guide() {
  const [p, set] = useState<{ title?: string; text?: string; html?: string; bad?: boolean }>(() => first() ?? {});
  useEffect(() => {
    if (p.html) return; let on = true;
    fetch(location.pathname).then(async (r) => { const d = new DOMParser().parseFromString(await r.text(), 'text/html'), m = d.querySelector('#root main'); if (on) set(r.ok && m ? { title: d.title, text: d.querySelector('meta[name=description]')?.getAttribute('content') ?? '', html: m.innerHTML } : { bad: true }); }, () => on && set({ bad: true }));
    return () => { on = false; };
  }, []); // eslint-disable-line
  useHead(p.title, p.text);
  const click = (e: MouseEvent) => { const h = (e.target as HTMLElement).closest('a')?.getAttribute('href'); if (h?.[0] === '/' && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) { e.preventDefault(); go(h); } };
  return p.bad ? <Missing what={tr('Cette page')} /> : p.html ? <div className="wrap page prose plain guide" onClick={click} dangerouslySetInnerHTML={{ __html: p.html }} /> : <Wait />;
}
