/** Les mouvements dont les données sont publiques et sûres : maison, réserve de marche en heures, fréquence en hertz, année. */
export const CAL: Record<string, { by: string; hours?: number; hz?: number; from?: number }> = {
  3130: { by: 'Rolex', hours: 48, hz: 4 }, 3135: { by: 'Rolex', hours: 48, hz: 4, from: 1988 }, 3235: { by: 'Rolex', hours: 70, hz: 4, from: 2015 }, 3230: { by: 'Rolex', hours: 70, hz: 4, from: 2020 }, 3285: { by: 'Rolex', hours: 70, hz: 4, from: 2018 }, 3255: { by: 'Rolex', hours: 70, hz: 4, from: 2015 },
  2236: { by: 'Rolex', hours: 55, hz: 4, from: 2014 }, 4130: { by: 'Rolex', hours: 72, hz: 4, from: 2000 }, 4131: { by: 'Rolex', hours: 72, hz: 4, from: 2023 }, 'Powermatic 80': { by: 'ETA', hours: 80, hz: 3 }, '6R35': { by: 'Seiko', hours: 70, hz: 3 }, '4R36': { by: 'Seiko', hours: 41, hz: 3 },
  8800: { by: 'Omega', hours: 55, hz: 3.5 }, '324 S C': { by: 'Patek Philippe', hours: 45, hz: 4 }, Alpha: { by: 'Nomos', hours: 43, hz: 3 }, 'H-10': { by: 'ETA', hours: 80, hz: 3 },
};
