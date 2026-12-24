"""Le montage : place chaque phrase sur le tempo, compose la musique, mélange avec la voix. python monte.py <recits.txt> <voix> <sortie> [clé…]"""
import sys, os, re, json, wave, subprocess, numpy as np, scipy.io.wavfile as W, scipy.signal as sg, random
sys.path.insert(0, os.path.dirname(__file__)); SR = 48000
import hashlib
def spoken(c):
    s = re.sub(r'\s+([,.])', r'\1', c[1] or c[0].replace('*', '').replace('’', "'").replace('…', ',').replace('« ', '').replace(' »', ''))
    if re.search(r'\d', s): from num2words import num2words; s = re.sub(r'\d+', lambda m: num2words(int(m[0]), lang='fr'), s.replace('10-10', 'dix-dix'))
    return s
def key(s): return hashlib.md5(s.encode()).hexdigest()[:12]
def voice(path, fast=1.05, lent=False):
    if lent: fast = .96
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', f'atempo={fast},highpass=f=75,equalizer=f=180:t=q:w=1:g=2,equalizer=f=3800:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=6:release=90:makeup=2', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float); h = SR // 100; e = np.sqrt(np.convolve(x ** 2, np.ones(h) / h, 'same')); on = e > max(.006, e.max() * .03)
    if not on.any(): return x, []
    i = np.flatnonzero(on); x, on = x[max(0, i[0] - 700):i[-1] + 2600], on[max(0, i[0] - 700):i[-1] + 2600]; out, gaps, k = [], [], 0; n = 0   # les blancs au-delà d'un quart de seconde sont raccourcis
    for m in re.finditer(r'0+|1+', ''.join('1' if v else '0' for v in on[::240])):
        a, b = m.start() * 240, min(len(x), m.end() * 240); s = x[a:b]
        if m.group()[0] == '0' and a > 0 and b < len(x):
            lim = .6 if lent else .26
            if len(s) > lim * SR: s = np.concatenate([s[:int(lim / 2 * SR)], s[-int(lim / 2 * SR):]])
            if len(s) > .07 * SR: gaps.append(((n + len(s) / 2) / SR, len(s) / SR))
        out.append(s); n += len(s)
    x = np.concatenate(out); x[:240] *= np.linspace(0, 1, 240); x[-900:] *= np.linspace(1, 0, 900); return x / (np.abs(x).max() + 1e-9), gaps
def words(cap, dur, gaps):
    """Minutage des mots : au prorata des lettres, recalé sur les vrais silences aux ponctuations."""
    gold, W_ = False, []
    for tok in cap.split():
        g0 = gold or tok.startswith('*'); gold = (gold or tok.startswith('*')) and not re.search(r'\*[^\w]*$', tok[1:] if tok.startswith('*') else tok); t = tok.replace('*', '')
        if re.fullmatch(r'[:?!»«]+', t) and W_: W_[-1]['w'] += ' ' + t
        else: W_.append({'w': t, 'g': g0})
    cost = lambda t: len(re.sub(r'\D', '', t)) * 3.2 + len(re.sub(r'[\W\d]', '', t)) + 1.2
    tot = sum(cost(x['w']) for x in W_); c = 0; ends = [i for i, x in enumerate(W_[:-1]) if re.search(r'[.,:!?…]$', x['w'])]; pos = []
    for x in W_: c += cost(x['w']); pos.append(c / tot * dur)
    pts = [(0, 0)]; free = sorted(gaps)
    for i in ends:
        near = [q for q in free if abs(q[0] - pos[i]) < .22 * dur + .15 and q[0] > pts[-1][1]]
        if near: q = min(near, key=lambda q: abs(q[0] - pos[i]) - q[1]); free.remove(q); pts.append((pos[i], q[0]))
    pts.append((dur, dur)); X, Y = zip(*pts); a = 0
    for x, p in zip(W_, pos): b = float(np.interp(p, X, Y)); x['a'], x['b'] = round(a, 3), round(b, 3); a = b
    return W_
STY = [dict(bpm=112, key=55., pat=(0, 6, 10), ch=(0, -4, 3, -2)), dict(bpm=120, key=49., pat=(0, 4, 8, 12), ch=(0, 3, -4, -2)), dict(bpm=104, key=58.27, pat=(0, 7, 10), ch=(0, -2, -4, -5)), dict(bpm=126, key=51.91, pat=(0, 4, 8, 12), ch=(0, 0, -4, 3))]
def env(n, k): return np.exp(-np.arange(n) / SR * k)
def lp(x, f, o=2): return sg.sosfilt(sg.butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sg.sosfilt(sg.butter(2, f, 'high', fs=SR, output='sos'), x)
def music(sty, d, cuts, end, drop, calm):
    S = STY[sty]; N = int(d * SR); L = {k: np.zeros(N) for k in ('drum', 'bass', 'arp', 'pad', 'fx')}; rng = np.random.default_rng(3 + sty); beat = 60 / S['bpm']; st = beat / 4
    def put(b, s, t, v=1.):
        i = int(t * SR)
        if 0 <= i < N: s = s[:N - i]; L[b][i:i + len(s)] += s * v
    n = int(.42 * SR); t = np.arange(n) / SR; kick = np.sin(2 * np.pi * (44 * t + 6.2 * (1 - np.exp(-t * 32)))) * env(n, 8.5) + hp(rng.normal(size=n), 3000) * env(n, 260) * .25
    n = int(.22 * SR); clap = hp(rng.normal(size=n), 900) * sum(np.where(np.arange(n) >= k * 480, np.exp(-np.maximum(0, np.arange(n) - k * 480) / SR * (90 if k < 2 else 26)), 0) for k in range(3)) * .35
    n = int(.06 * SR); hat = hp(rng.normal(size=n), 7500) * env(n, 75); n = int(.05 * SR); tt = np.arange(n) / SR; tick = (np.sin(2 * np.pi * 3100 * tt) + .5 * np.sin(2 * np.pi * 5300 * tt)) * env(n, 150)
    live = lambda x: drop <= x < end - .02 and not (calm[0] <= x < calm[1]); k = 0; x = 0.
    while x < end:
        bar = int(x // (beat * 4)); s16 = k % 16; root = S['key'] * 2 ** (S['ch'][bar % 4] / 12)
        if live(x):
            if s16 in S['pat']: put('drum', kick, x, .95)
            if s16 in (4, 12): put('drum', clap, x, .8)
            if k % 2 == 0 or rng.random() < .18: put('drum', hat, x, .16 if k % 4 else .28)
            if s16 in (0, 3, 6, 10, 13): m = int(st * 2.2 * SR); u = np.arange(m) / SR; put('bass', np.tanh(1.8 * (np.sin(2 * np.pi * root * u) + .35 * np.sin(4 * np.pi * root * u))) * env(m, 5) * np.minimum(1, u * 300), x, .5)
        else:
            if k % 4 == 0: put('drum', tick, x, .3 if k % 8 else .5)
        if k % 2 == 0 or live(x):
            deg = (0, 7, 12, 15, 19, 15, 12, 7)[k % 8]; f = root * 4 * 2 ** (deg / 12); m = int(.34 * SR); u = np.arange(m) / SR; w = sum(np.sin(2 * np.pi * f * h * u + h) / h ** 1.5 for h in (1, 2, 3, 5)); put('arp', w * env(m, 11) * np.minimum(1, u * 500), x, .085 if live(x) else .05)
        if k % 16 == 0:
            m = min(N - int(x * SR), int((beat * 4 + .5) * SR)); u = np.arange(m) / SR; q = sum(sg.sawtooth(2 * np.pi * root * 2 * 2 ** (z / 12) * dd * u) for z in (0, 7, 15) for dd in (.996, 1.004)); put('pad', lp(q, 700) * np.minimum(1, u / .5) * np.minimum(1, (m / SR - u) / .5), x, .035)
        k += 1; x = k * st
    def rise(at, dur, v): m = int(dur * SR); u = np.linspace(0, 1, m); z = rng.normal(size=m); put('fx', (hp(z, 2500) * u + lp(z, 900) * (1 - u)) * u ** 2.6, at - dur, v)
    def hit(at, v): m = int(1.6 * SR); u = np.arange(m) / SR; put('fx', np.sin(2 * np.pi * (36 * u + 5 * (1 - np.exp(-u * 14)))) * env(m, 3.2) + lp(rng.normal(size=m), 2600) * env(m, 7) * .3, at, v)
    rise(drop, 1.1, .22); hit(0, .7); hit(drop, .95); rise(calm[1], .9, .2); hit(calm[1], .8); rise(end, 1., .25); hit(end, 1.)
    for i, c in enumerate(cuts): rise(c, .22, .09 + .05 * (i % 3 == 0))
    m = int(3 * SR); u = np.arange(m) / SR
    for f, v in ((8, 1), (12, .6), (16, .5), (19, .35)): put('fx', np.sin(2 * np.pi * S['key'] * f * u) * env(m, 1.6 + f / 14) * np.minimum(1, u * 800), end, v * .16)   # le timbre de la fin
    duck = 1 - .5 * np.clip(sg.lfilter([1 - .9996], [1, -.9996], np.abs(L['drum'])) * 9, 0, 1)
    return L['drum'] + (L['bass'] + L['arp'] + L['pad']) * duck + L['fx']
def doc(d, end, P):
    """La musique des récits longs : piano, nappes, tic-tac. « m= » règle sa force (0 seul, 1 posé, 2 ample)."""
    N = int(d * SR); out = np.zeros(N); wet = np.zeros(N); beat = 60 / 76; rng = np.random.default_rng(5); lv = []; m = 1
    for p in P: m = int(p.get('m', m)); lv.append((p['a'], m))
    level = lambda t: [m for a, m in lv if a <= t + .01][-1]
    CH = [(45, 57, 60, 64, 71), (41, 57, 60, 65, 72), (48, 55, 60, 64, 67), (43, 55, 59, 62, 69)]; hz = lambda n: 440 * 2 ** ((n - 69) / 12)
    def put(b, s, t, v): i = max(0, int(t * SR)); s = s[:max(0, N - i)]; b[i:i + len(s)] += s * v
    def piano(n, l=3.2): u = np.arange(int(l * SR)) / SR; f = hz(n); return sum(np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * u) * np.exp(-u * (1.1 + h * .9 + f / 900)) / h ** 1.35 for h in range(1, 8)) * np.minimum(1, u * 260)
    tt = np.arange(int(.05 * SR)) / SR; tick = (np.sin(2 * np.pi * 2900 * tt) + .4 * np.sin(2 * np.pi * 4700 * tt)) * np.exp(-tt * 170); u = np.arange(int(.6 * SR)) / SR; boum = np.sin(2 * np.pi * (46 * u + 2.4 * (1 - np.exp(-u * 24)))) * np.exp(-u * 7); k = 0
    while k * beat < end:
        t = k * beat; b = k % 4; c = CH[(k // 8) % 4]; L = level(t); put(out, tick, t, .05 if k % 2 else .08)
        if k % 8 == 0:
            q = min(end + 1.5 - t, beat * 8 + 1.2); w = np.arange(int(q * SR)) / SR; e = np.minimum(1, w / 1.4) * np.clip((q - w) / 1.4, 0, 1); put(wet, lp(sum(sg.sawtooth(2 * np.pi * hz(n) * z * w + n) for n in c[:4] for z in (.997, 1.003)), 520 + 260 * L) * e, t, .022 + .012 * L); put(out, np.sin(2 * np.pi * hz(c[0] - 12) * w) * e, t, .1 + .05 * L); put(wet, piano(c[0], 5), t, .22)
        pat = (1, 2, 3, 4, 3, 2, 1, 3)
        for h in range(2):
            if L == 0 and (k % 4 or h): continue
            if L == 1 and h and k % 2: continue
            put(wet, piano(c[pat[(k * 2 + h) % 8]] + (12 if L == 2 and h else 0)), t + h * beat / 2 + rng.normal() * .004, .13 + .03 * (b == 0))
        if L == 2: put(out, boum, t, .32 if b in (0, 2) else .12)
        k += 1
    for a, m in lv[1:]:
        pass
    n = int(1.9 * SR); ir = rng.normal(size=n) * np.exp(-np.arange(n) / SR * 3.4); ir = lp(ir, 3800); out += wet + sg.fftconvolve(wet, ir)[:N] * .012 * 1.2
    for n, v in ((57, .3), (64, .25), (69, .25), (76, .16)): put(out, piano(n, 3), end, v)
    return out
def main():
    src, vox, out, *only = sys.argv[1:]; os.makedirs(out, exist_ok=True); films = []
    for l in open(src, encoding='utf8'):
        l = l.rstrip('\n')
        if l.startswith('## '): k, t, *z = [x.strip() for x in l[3:].split('|')]; films.append(dict(k=k, titre=t, lent='lent' in z, l=[]))
        elif '~' in l and l[0] != '#': films[-1]['l'].append([x.strip() for x in l.split('~')] + [''] * 3)
    for fi, F in enumerate(films):
        if only and not any(F['k'].startswith(o) for o in only): continue
        if not all(os.path.exists(f"{vox}/{key(spoken(c))}.wav") for c in F['l']): print(F['k'], 'voix incomplète'); continue
        lent = F['lent']; sty = fi % len(STY); half = 60 / (76 if lent else STY[sty]['bpm']) / 2; t = 0.; P = []; track = []
        for i, c in enumerate(F['l']):
            x, gaps = voice(f"{vox}/{key(spoken(c))}.wav", lent=lent); d = len(x) / SR; opt = dict(re.findall(r'(\w+)=(.+?)(?=\s+\w+=|$)', c[3])); a = t if not i else t + float(P[-1].get('pause', .42)) if lent else np.ceil((t + .03) / half) * half
            P.append(dict(a=round(a, 3), d=round(d, 3), w=words(c[0], d, gaps), im=[z for z in c[2].split(',') if z], **opt)); track.append((a, x)); t = a + d
        if lent: t += .5
        for p, q in zip(P, P[1:]): p['b'] = q['a']
        end = float(np.ceil((t + .12) / half) * half); P[-1]['b'] = round(end, 3); D = end + 3.0; N = int(D * SR); v = np.zeros(N)
        for a, x in track: i = int(a * SR); v[i:i + len(x)] += x[:N - i]
        drop = P[1]['a']; n = len(P); calm = (P[-3]['a'], P[-2]['a']) if n > 6 else (0, 0); cuts = []
        for p in P[1:]: m = max(1, len(p['im'])); cuts += [p['a'] + (p['b'] - p['a']) * j / m for j in range(m)]
        mu = (doc(D, end, P) if lent else music(sty, D, cuts, end, drop, calm))[:N]; mu /= np.abs(mu).max(); e = np.minimum(1, sg.lfilter([1 - .99985], [1, -.99985], np.abs(v)) * 11); mu *= 1 - .52 * e
        mu *= .72 if lent else 1; st = np.stack([v * .9 + mu * .5, v * .9 + np.roll(mu, 260) * .5], 1); st[-int(.6 * SR):] *= np.linspace(1, 0, int(.6 * SR))[:, None]; st = np.tanh(st * 1.05) * .9
        W.write(f"{out}/{F['k']}.brut.wav", SR, (st * 32000).astype('int16')); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f"{out}/{F['k']}.brut.wav", '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-ar', str(SR), f"{out}/{F['k']}.wav"]); os.remove(f"{out}/{F['k']}.brut.wav")
        json.dump(dict(lent=lent, k=F['k'], titre=F['titre'], end=end, d=D, beat=half * 2, p=P), open(f"{out}/{F['k']}.json", 'w'), ensure_ascii=False); print(F['k'], round(D, 1), 's', flush=True)
if __name__ == '__main__': main()
