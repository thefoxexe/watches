"""Le son du format long : voix, musique qui change de ton à chaque chapitre, bruitages calés sur les plans. python son.py <film.txt> <voix> <sortie>"""
import sys, os, re, json, subprocess, numpy as np, scipy.io.wavfile as W, scipy.signal as sg
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from monte import SR, key, spoken, voice, words, lp, hp
src, vox, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); L = []; K = None
for l in open(src, encoding='utf8'):
    l = l.rstrip('\n')
    if l.startswith('## '): K, titre, *_ = [x.strip() for x in l[3:].split('|')]
    elif '~' in l and l[0] != '#': L.append([x.strip() for x in l.split('~')] + [''] * 3)
miss = [c[0] for c in L if not os.path.exists(f'{vox}/{key(spoken(c))}.wav')]
if miss: sys.exit('voix manquantes : ' + ' / '.join(miss))
P, track, t = [], [], .5
for i, c in enumerate(L):
    x, gaps = voice(f'{vox}/{key(spoken(c))}.wav', lent=True); d = len(x) / SR; opt = dict(re.findall(r'(\w+)=(.+?)(?=\s+\w+=|$)', c[3])); im = [z for z in c[2].split(',') if z]
    a = t + (float(P[-1].get('pause', .42 if K == 'rolex' else .64)) if P else 0)
    # sur une carte de chapitre, l'image arrive un peu avant la voix
    P.append(dict(a=round(a, 3), d=round(d, 3), w=words(c[0], d, gaps), im=im, **opt)); track.append((a, x)); t = a + d
for p, q in zip(P, P[1:]): p['b'] = q['a']
P[0]['a0'] = 0; end = round(t + 4.5, 3); P[-1]['b'] = end; D = end + 1.5; N = int(D * SR); v = np.zeros(N)
for a, x in track: i = int(a * SR); v[i:i + len(x)] += x[:N - i]
rng = np.random.default_rng(10); dry, wet, fx = np.zeros(N), np.zeros(N), np.zeros(N); beat = 60 / dict(omega=84, patek=74, cartier=76, seiko=86, breguet=72).get(K, 80); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def put(b, s, t, v): i = max(0, int(t * SR)); s = s[:max(0, N - i)]; b[i:i + len(s)] += s * v
lv, m = [], 1
for p in P: m = int(p.get('m', m)); lv.append((p['a'], m))
level = lambda t: ([m for a, m in lv if a <= t + .01] or [0])[-1]
chaps = [(p['a'], int(p['im'][0].split(':')[1])) for p in P if p['im'][0].startswith('@chap')]; J = dict(omega=0, patek=1, cartier=2, seiko=3, breguet=4).get(K, -1); TON = [[0, 0, 3, 5, -2, 3, -4, 5, -2, 3], [0, 5, 3, 0, -2, 3, 5, -4, 2, 5], [0, 3, 5, 0, 3, -4, -2, 3, 5, 0], [0, 2, 5, -4, 0, 5, 3, -2, 0, 3], [0, -2, 3, -4, 0, 5, 3, -2, -4, 3]][J] if J >= 0 else [0, 0, 3, 5, -2, 3, -4, 5, -2, 3]; ton = lambda t: ([TON[c] for a, c in chaps if a <= t + .01] or [0])[-1]
CH = [(45, 57, 60, 64, 71), (41, 57, 60, 65, 72), (48, 55, 60, 64, 67), (43, 55, 59, 62, 69)]; CH2 = [(41, 53, 57, 60, 67), (43, 55, 59, 62, 69), (45, 57, 60, 64, 72), (40, 55, 59, 64, 71)]
def piano(n, l=3.2): u = np.arange(int(l * SR)) / SR; f = hz(n); return sum(np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * u) * np.exp(-u * (1.1 + h * .9 + f / 900)) / h ** 1.35 for h in range(1, 8)) * np.minimum(1, u * 260)
MEMO = {}
def pno(n, l=3.2): return MEMO.setdefault((n, l), piano(n, l))
tt = np.arange(int(.05 * SR)) / SR; tick = (np.sin(2 * np.pi * 2900 * tt) + .4 * np.sin(2 * np.pi * 4700 * tt)) * np.exp(-tt * 170); u = np.arange(int(.6 * SR)) / SR; boum = np.sin(2 * np.pi * (46 * u + 2.4 * (1 - np.exp(-u * 24)))) * np.exp(-u * 7); n = int(.05 * SR); shk = hp(rng.normal(size=n), 6500) * np.exp(-np.arange(n) / SR * 80)
k = 0
while k * beat < end - 2:
    t = k * beat; b = k % 4; T = ton(t); par = (sum(a <= t for a, _ in chaps)) % 2; c = [x + T for x in (CH2 if par else CH)[(k // 8) % 4]]; c = [x - 12 if x > 76 else x for x in c]; Lv = level(t); put(dry, tick, t, .035 if k % 2 else .06)
    if k % 8 == 0:
        q = min(end + 1 - t, beat * 8 + 1.2); w = np.arange(int(q * SR)) / SR; e = np.minimum(1, w / 1.4) * np.clip((q - w) / 1.4, 0, 1); put(wet, lp(sum(sg.sawtooth(2 * np.pi * hz(n) * z * w + n) for n in c[:4] for z in (.997, 1.003)), 480 + 280 * Lv) * e, t, .022 + .012 * Lv); put(dry, np.sin(2 * np.pi * hz(c[0] - 12) * w) * e, t, .1 + .05 * Lv); put(wet, pno(c[0], 5), t, .22)
        if Lv == 2: put(wet, lp(sum(sg.sawtooth(2 * np.pi * hz(c[z] + 12) * d * w + z) for z in (2, 3) for d in (.996, 1.004)), 1500) * e, t, .012)
    pat = (1, 2, 3, 4, 3, 2, 1, 3) if (k // 32) % 2 == 0 else (4, 2, 3, 1, 2, 4, 3, 2)
    for h in range(2):
        if (Lv == 0 and (k % 4 or h)) or (Lv == 1 and h and k % 2): continue
        put(wet, pno(c[pat[(k * 2 + h) % 8]] + (12 if Lv == 2 and h else 0)), t + h * beat / 2 + rng.normal() * .004, .13 + .03 * (b == 0))
    if Lv == 2: put(dry, boum, t, .34 if b in (0, 2) else .12); put(dry, shk, t + beat / 2, .05)
    k += 1
n = int(1.9 * SR); ir = lp(rng.normal(size=n) * np.exp(-np.arange(n) / SR * 3.4), 3800); mu = dry + wet + sg.fftconvolve(wet, ir)[:N] * .0145; mu /= np.abs(mu).max()
def whoosh(at, dur, v): m = int(dur * SR); u = np.linspace(0, 1, m); z = rng.normal(size=m); put(fx, (hp(z, 1800) * u + lp(z, 700) * (1 - u) * 2) * np.sin(np.pi * u ** 1.6) ** 2, at - dur * .55, v)
def grave(at, v): m = int(2.4 * SR); u = np.arange(m) / SR; put(fx, np.sin(2 * np.pi * (34 * u + 5 * (1 - np.exp(-u * 12)))) * np.exp(-u * 2.2) + lp(rng.normal(size=m), 1500) * np.exp(-u * 6) * .25, at, v)
def cloche(at, v): m = int(3 * SR); u = np.arange(m) / SR; put(fx, sum(np.sin(2 * np.pi * f * u) * np.exp(-u * (1.4 + f / 1400)) * g for f, g in ((880, 1), (1320, .5), (2217, .3), (3520, .15))) * np.minimum(1, u * 900), at, v)
def clic(at, v): put(fx, np.concatenate([tick, tick * .6]), at, v)
prev = None; fam = lambda p, n: any(k.startswith('@' + n) for k in p['im'])
for p in P:
    for j, k_ in enumerate(p['im']):
        a = p['a'] + (p['b'] - p['a']) * j / len(p['im']); i_ = k_.split(':')[0] if k_[0] == '@' and not k_.startswith(('@chap', '@carte')) else k_
        if k_.startswith('@chap'):
            grave(a + .05, .55); whoosh(a, .9, .10)
            for q in range(26): clic(a + .15 + 1.6 * (.5 + .5 * np.sin((q / 25 - .5) * np.pi)), .05)
            cloche(a + 1.85, .05)
        elif i_ != prev or k_[0] not in '@=': whoosh(a, .55, .05)
        elif k_.startswith('@tel'): whoosh(a, .4, .06)
        prev = i_
def at(w, n=0):
    f = lambda s: re.sub('[^a-z0-9]', '', s.lower().replace('é', 'e'))
    for p in P:
        for x in p['w']:
            if f(x['w']).startswith(w):
                if n == 0: return p['a'] + x['a']
                n -= 1
g0 = at('classe') if K == 'rolex' else None
if g0: grave(g0 + .2, .6)                                        # le tampon
for q in P:
    if q['im'] == ['@nom']:
        for z in range(5): clic(q['a'] + .1 + z * .13, .3)
        grave(q['a'] + .75, .7); cloche(q['a'] + .75, .10)
    if q['im'] == ['@fin'] or q['im'] == ['@logo']: cloche(q['a'] + .2, .08); grave(q['a'] + .1, .4)
if K == 'rolex': i0 = [i for i, p in enumerate(P) if p['im'] == ['@encheres']][1]; cloche(P[i0]['a'] + .7, .12); grave(P[i0]['a'] + .7, .8)
if K != 'rolex':
    pr = None
    for q in P:
        n0 = q['im'][-1]; one = n0 != pr; pr = n0; a0 = q['a'] + (q['b'] - q['a']) * (len(q['im']) - 1) / len(q['im'])
        if n0.startswith('@d3') and one: cloche(a0 + .25, .035); grave(a0 + .1, .22)
        if n0.startswith('@etapes') and one: [clic(a0 + .5 + z * .5, .16) for z in range(3)]
        if n0.startswith('@lettre') and one: [clic(a0 + 1 + z * .16, .07) for z in range(12)]
        if n0.startswith('@grille') and one: [clic(a0 + .2 + z * .07, .08) for z in range(20)]
        if n0.startswith('@compte') and one: [clic(z, .28) for z in np.arange(a0 + .3, q['b'], .5)]
        if n0.startswith('@encheres') and one: z = a0 + min((q['b'] - a0) * .62, 5.2); grave(z + .1, .8); cloche(z + .15, .11)
        if n0.startswith(('@nombre', '@mot')) and one: grave(a0 + .1, .4); cloche(a0 + .3, .05)
duck = 1 - .55 * np.minimum(1, sg.lfilter([1 - .99985], [1, -.99985], np.abs(v)) * 11); mu *= duck * .74; fx *= .55 + .45 * duck
st = np.stack([v * .9 + mu * .5 + fx, v * .9 + np.roll(mu, 260) * .5 + np.roll(fx, 120)], 1); z = int(1.6 * SR); st[-z:] *= np.linspace(1, 0, z)[:, None]; st = np.tanh(st * 1.05) * .9
W.write(f'{out}/{K}.brut.wav', SR, (st * 32000).astype('int16')); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{out}/{K}.brut.wav', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-ar', str(SR), f'{out}/{K}.wav'], check=True); os.remove(f'{out}/{K}.brut.wav')
P[0]['a'] = P[0]['a']; json.dump(dict(k=K, titre=titre, end=end, d=round(D, 3), p=P), open(f'{out}/{K}.json', 'w'), ensure_ascii=False)
print(K, f'{D / 60:.2f} min', len(P), 'phrases', sum(len(p['w']) for p in P), 'mots'); print('\n'.join(f"{int(a // 60)}:{int(a % 60):02d} chapitre {c + 1}" for a, c in chaps))
