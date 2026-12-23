import { expect, it } from 'vitest';
import { foreign, guess } from './tongue';
it('reconnaît la langue d’un message', () => {
  expect(guess('Combien de temps faut-il attendre une Rolex en boutique ?')).toBe('fr'); expect(guess('What do you check first when you buy a watch?')).toBe('en');
  expect(guess('Sehr schöne Uhr, was ist das für ein Band?')).toBe('de'); expect(guess('Bellissimo orologio, è un regalo di mio padre')).toBe('it'); expect(guess('とても美しい時計です')).toBe('?');
});
it('ne propose de traduire que ce qui est dans une autre langue', () => {
  expect(foreign('L’autre octogone.', 'fr')).toBe(false); expect(foreign('L’autre octogone.', 'de')).toBe(true); expect(foreign('Speedmaster 3861', 'en')).toBe(false); expect(foreign('Love it!', 'en')).toBe(false);
});
