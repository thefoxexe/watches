import { fail, photoOf, src, type Photo } from '../data/photos';
import type { Watch } from '../data/watches';
import { WatchArt } from './WatchArt';

export const Img = ({ p, alt = '', eager = false, className }: { p: Photo; alt?: string; eager?: boolean; className?: string }) => (
  <img className={className} src={src(p)} alt={alt} width={p.w} height={p.h} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => fail(p)} style={{ objectPosition: `${p.x ?? 50}% ${p.y ?? 50}%` }} />
);

/** Vraie photo si une photo libre existe, sinon dessin schématique. */
export function WatchImage({ w, alt = '', eager }: { w: Watch; alt?: string; eager?: boolean }) {
  const m = photoOf(w);
  return m ? <Img p={m.p} alt={alt} eager={eager} /> : <WatchArt art={w.art} metal={w.metal} label={alt || undefined} />;
}

export const lic = (p: Photo) => (p.lic === 'Public domain' ? 'domaine public' : p.lic);
export const Credit = ({ p, lead = 'Photo' }: { p: Photo; lead?: string }) => (
  <small className="credit">{lead} : <a href={p.page}>{p.by || 'auteur indiqué sur Commons'}</a>, {p.licurl ? <a href={p.licurl}>{lic(p)}</a> : lic(p)}, recadrée</small>
);
