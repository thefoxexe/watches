"""Son original des pubs : tic-tac, nappe grave, souffles aux coupes, timbre final. python son.py <dossier> <pub>"""
import sys, json, wave, numpy as np
out, n = sys.argv[1:3]; q = json.load(open(f'{out}/{n}.json')); SR = 48000; N = int(q['d'] * SR); T = np.arange(N) / SR; mix = np.zeros((N, 2)); rng = np.random.default_rng(10); cue = q['cues']; ring = cue['ring']
def put(s, t, pan=0., vol=1.):
    i = int(t * SR); s = s[:max(0, N - i)]; mix[i:i + len(s), 0] += s * vol * np.sqrt((1 - pan) / 2) * 1.41; mix[i:i + len(s), 1] += s * vol * np.sqrt((1 + pan) / 2) * 1.41
def band(x, lo, hi): f = np.fft.rfft(x); k = np.fft.rfftfreq(len(x), 1 / SR); f *= 1 / (1 + (lo / np.maximum(k, 1)) ** 4) / (1 + (k / hi) ** 4); return np.fft.irfft(f, len(x))
def tick(f, d=.05): t = np.arange(int(d * SR)) / SR; return band(rng.normal(size=len(t)) * np.exp(-t * 420) * .9 + np.sin(2 * np.pi * f * t) * np.exp(-t * 190) * .6 + np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 330) * .35, 900, 9500)
for i in range(int(ring / .25)):  # quatre battements par seconde, le premier de chaque demi-seconde appuyé
    if i * .25 < ring - .3: put(tick(2350 if i % 2 else 3050), i * .25, -.35 if i % 2 else .35, .30 if i % 2 else .5)
t = np.arange(int(.5 * SR)) / SR; kick = np.sin(2 * np.pi * (46 * t + 26 * (1 - np.exp(-t * 28)) / 28 * 2)) * np.exp(-t * 9)
for i in range(int(ring / .5)):
    if i >= 5 and i * .5 < ring - .4: put(kick, i * .5, 0, .55 if i % 2 == 0 else .28)
def pad(fs, a, b, v):  # nappe : partiels désaccordés, attaque et chute lentes
    t = np.arange(int((b - a) * SR)) / SR; e = np.minimum(1, t / 1.2) * np.minimum(1, (b - a - t) / .8)
    for f in fs:
        for d, p in ((-.35, -.6), (.35, .6)): put(sum(np.sin(2 * np.pi * (f + d) * h * t + h) / h ** 1.9 for h in range(1, 7)) * e * v, a, p)
half = ring / 2; pad([55, 110, 164.8, 246.9], 0, half + .6, .05); pad([43.65, 87.3, 130.8, 220, 261.6], half - .2, ring + .4, .055); pad([55, 110, 164.8, 220, 277.2, 329.6], ring - .2, q['d'], .05)
def whoosh(d): t = np.linspace(0, 1, int(d * SR)); x = rng.normal(size=len(t)); return (band(x, 300, 1400) * (1 - t) + band(x, 1500, 7000) * t) * t ** 3
for c in cue['cut']:
    if c > .6: put(whoosh(.45), c - .45, rng.uniform(-.4, .4), .30)
    t = np.arange(int(.9 * SR)) / SR; put(np.sin(2 * np.pi * 41 * t) * np.exp(-t * 5), c, 0, .45)
for i, c in enumerate(cue['pop']): t = np.arange(int(.25 * SR)) / SR; put(np.sin(2 * np.pi * [660, 740, 880][i % 3] * t) * np.exp(-t * 26), c, 0, .22)
for c in cue.get('snap', []):  # déclencheur : le miroir, puis le rideau
    for d, f, v in ((0, 1900, 1.0), (.075, 1300, .8)): t = np.arange(int(.09 * SR)) / SR; put(band(rng.normal(size=len(t)), 700, 6500) * np.exp(-t * 75) * 1.1 + np.sin(2 * np.pi * f * t) * np.exp(-t * 120) * .5, c + d, 0, v)
t = np.arange(int(4.5 * SR)) / SR
for f, v, k in ((220, 1, .9), (440, .55, 1.2), (607, .42, 1.6), (880, .34, 1.9), (1188, .25, 2.6), (1912, .12, 3.6)): put(np.sin(2 * np.pi * f * t) * np.exp(-t * k) * np.minimum(1, t * 900), ring, rng.uniform(-.3, .3), v * .20)
wet = np.zeros_like(mix)  # petite salle
for d, v in ((.031, .22), (.047, .18), (.071, .15), (.103, .11), (.151, .08), (.211, .06)): k = int(d * SR); wet[k:] += mix[:-k, ::-1] * v
mix += wet; mix[-int(.7 * SR):] *= np.linspace(1, 0, int(.7 * SR))[:, None] ** 1.5; mix = np.tanh(mix / np.abs(mix).max() * 1.5) * .84
with wave.open(f'{out}/{n}.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
