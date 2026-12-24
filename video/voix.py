"""La voix off de la série, phrase par phrase : Pocket TTS de Kyutai (modèle libre, CC BY 4.0), voix « estelle ». Chaque phrase est transcrite puis comparée au texte ; on garde la meilleure prise.
python voix.py <recits.txt> <dossier> [part/total]"""
import sys, os, re, hashlib, difflib, unicodedata, numpy as np, torch, scipy.io.wavfile as W
from pocket_tts import TTSModel
from faster_whisper import WhisperModel
src, out = sys.argv[1:3]; part, tot = map(int, (sys.argv[3] if len(sys.argv) > 3 else '0/1').split('/')); os.makedirs(out, exist_ok=True); torch.set_num_threads(max(1, 4 // tot))
def spoken(c):
    s = re.sub(r'\s+([,.])', r'\1', c[1] or c[0].replace('*', '').replace('’', "'").replace('…', ',').replace('« ', '').replace(' »', ''))
    if re.search(r'\d', s): from num2words import num2words; s = re.sub(r'\d+', lambda m: num2words(int(m[0]), lang='fr'), s.replace('10-10', 'dix-dix'))
    return s
def key(s): return hashlib.md5(s.encode()).hexdigest()[:12]
def flat(s): s = unicodedata.normalize('NFD', s.lower()); return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if not unicodedata.combining(c)))
if __name__ == '__main__':
    L = [([x.strip() for x in l.split('~')]) for l in open(src, encoding='utf8') if '~' in l and l[0] != '#']
    m = TTSModel.load_model(language='french'); st = m.get_state_for_audio_prompt('estelle'); w = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=max(1, 4 // tot))
    for i, c in enumerate(L):
        s = spoken(c); f = f'{out}/{key(s)}.wav'
        if i % tot != part or os.path.exists(f): continue
        best = (-1,); shown = c[0].replace('*', '')
        for k in range(4):
            torch.manual_seed(11 + k); a = m.generate_audio(st, s).numpy(); import scipy.signal as g
            t = ' '.join(x.text for x in w.transcribe(g.resample_poly(a, 2, 3).astype('float32'), language='fr', beam_size=2)[0]); r = max(difflib.SequenceMatcher(None, flat(t), flat(x)).ratio() for x in (s, shown))
            if r > best[0]: best = (r, a, t)
            if r > .93: break
        W.write(f, m.sample_rate, best[1]); print(f'{best[0]:.2f}', round(len(best[1]) / m.sample_rate, 1), s, '|', best[2] if best[0] < .93 else '', flush=True)
    print('FIN')
