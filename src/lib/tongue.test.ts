import { expect, it } from 'vitest';
import { foreign, guess } from './tongue';
it('reconnaît la langue d’un message', () => {
  expect(guess('Combien de temps faut-il attendre une Rolex en boutique ?')).toBe('fr'); expect(guess('What do you check first when you buy a watch?')).toBe('en');
  expect(guess('Sehr schöne Uhr, was ist das für ein Band?')).toBe('de'); expect(guess('Bellissimo orologio, è un regalo di mio padre')).toBe('it'); expect(guess('とても美しい時計です')).toBe('?');
});
it('ne propose de traduire que ce qui est dans une autre langue', () => {
  expect(foreign('L’autre octogone.', 'fr')).toBe(false); expect(foreign('L’autre octogone.', 'de')).toBe(true); expect(foreign('Speedmaster 3861', 'en')).toBe(false); expect(foreign('Love it!', 'en')).toBe(false);
});
it('laisse « Wrist check » tel quel et jette une traduction qui invente', async () => {
  // @ts-expect-error une fonction du serveur, sans types
  const { faithful, same } = await import('../../api/traduire.js');
  expect(foreign('Wrist check', 'fr')).toBe(false); expect(same('Wrist check ⌚')).toBe(true); expect(same('Wrist check with my dad')).toBe(false);
  expect(faithful('Wrist check', 'Salut à tous ! Je porte une [Brand Name] [Model Name]. #watchfam')).toBe(false);
  expect(faithful('Propre !!', 'Clean!!')).toBe(true); expect(faithful('Love it', 'Je l’adore vraiment beaucoup')).toBe(true);
});
