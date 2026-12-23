import { expect, it } from 'vitest';
import { b64, seal, un64, vapid } from '../../supabase/functions/push/webpush';

const EC = { name: 'ECDH', namedCurve: 'P-256' };
it('chiffre une notification exactement comme l’exemple de la norme (RFC 8291, annexe A)', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', d = 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', raw = un64(pub);
  const jwk = { kty: 'EC', crv: 'P-256', d, x: b64(raw.slice(1, 33)), y: b64(raw.slice(33)), ext: true };
  const own = { privateKey: await crypto.subtle.importKey('jwk', jwk, EC, true, ['deriveBits']), publicKey: await crypto.subtle.importKey('raw', raw, EC, true, []) };
  const out = await seal('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', own, un64('DGv6ra1nlYgDCS1FRnbzlw'));
  expect(b64(out)).toBe('DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
it('signe un jeton que le service peut vérifier', async () => {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), pub = b64(await crypto.subtle.exportKey('raw', k.publicKey));
  const h = await vapid('https://fcm.googleapis.com/fcm/send/x', pub, await crypto.subtle.exportKey('jwk', k.privateKey), 'https://exemple.ch'), [a, b, c] = /t=([^,]+)/.exec(h)![1].split('.');
  expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.publicKey, un64(c), new TextEncoder().encode(`${a}.${b}`))).toBe(true);
  expect(JSON.parse(atob(b)).aud).toBe('https://fcm.googleapis.com');
});
