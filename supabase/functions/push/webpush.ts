// Web Push sans bibliothèque : message chiffré pour l'appareil (RFC 8291, aes128gcm) et jeton signé pour son service (RFC 8292).
export const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const utf = (s: string) => new TextEncoder().encode(s), EC = { name: 'ECDH', namedCurve: 'P-256' };
const cat = (...l: Uint8Array[]) => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) { const k = await crypto.subtle.importKey('raw', ikm as BufferSource, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: salt as BufferSource, info: info as BufferSource }, k, n * 8)); }

/** « own » et « salt » ne servent qu'à rejouer l'exemple de la norme dans les tests. */
export async function seal(text: string, p256dh: string, auth: string, own?: CryptoKeyPair, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const pair = own ?? ((await crypto.subtle.generateKey(EC, true, ['deriveBits'])) as CryptoKeyPair), ua = un64(p256dh), as = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, EC, false, []) }, pair.privateKey, 256));
  const ikm = await hkdf(un64(auth), shared, cat(utf('WebPush: info\0'), ua, as), 32), cek = await hkdf(salt, ikm, utf('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, utf('Content-Encoding: nonce\0'), 12);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce as BufferSource }, await crypto.subtle.importKey('raw', cek as BufferSource, 'AES-GCM', false, ['encrypt']), cat(utf(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, body);
}
export async function vapid(endpoint: string, pub: string, jwk: JsonWebKey, sub: string) {
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const t = `${b64(utf('{"typ":"JWT","alg":"ES256"}'))}.${b64(utf(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub })))}`;
  return `vapid t=${t}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf(t)))}, k=${pub}`;
}
