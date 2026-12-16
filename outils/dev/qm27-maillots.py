#!/usr/bin/env python3
# mon-ecran-version: 5b5e0b58
"""QM27 (v193) — repeint les maillots d'après les couleurs de QMD.CLUBS, sans la planche d'origine (modeles.png n'est pas dans le dépôt).
Les 12 modèles ont été reconstruits depuis les maillots de v99 : pour chaque pixel, la part de couleur 1, de couleur 2, de liseré et de couleur fixe
(qm27-maillots-modeles.npz). Même règle que qm27-decoupe2.py : modèle tiré de l'identifiant, liseré et maillot extérieur selon la clarté.
Usage : python3 outils/dev/qm27-maillots.py [identifiant…]   (sans identifiant : les clubs des championnats, hors réserve)
        python3 outils/dev/qm27-maillots.py --monde          (les 192 clubs et les 63 sélections de qm27-monde.js)"""
import sys, os, json, hashlib, subprocess
import numpy as np
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(ICI, '..', '..')
MOD = np.load(os.path.join(ICI, 'qm27-maillots-modeles.npz'))['m'].astype(float) / 170
JS = """const fs=require('fs'),vm=require('vm'),c={console,Math,Date,JSON};c.globalThis=c;vm.createContext(c);
for(const f of ['qm27-donnees.js','qm27-monde.js'])if(fs.existsSync(f))vm.runInContext(fs.readFileSync(f,'utf8'),c);
const L=process.argv[1]==='monde'?[...c.QMW.CLUBS.map(x=>[x[0],x[4],x[6],x[7]]),...Object.entries(c.QMW.NATIONS).map(([n,x])=>[n,x.ligue,...x.couleurs])]:c.QMD.CLUBS.map(x=>[x[0],x[4],x[6],x[7]]);console.log(JSON.stringify(L))"""
hexa = lambda c: np.array([int(c.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)], float)
lum = lambda c: (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255
CLAIR, SOMBRE = hexa('#f2efe6'), hexa('#1d2533')

def peindre(id, c1, c2, c3):
    m = MOD[int(hashlib.md5(('maillot' + id).encode()).hexdigest(), 16) % 12]
    rgb = m[..., :3] @ np.stack([c1, c2, c3]) + m[..., 3:6] * 255
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(m[..., 6], 0, 1) * 255]).round().astype(np.uint8), 'RGBA')

def maillots(id, a, b):
    c1, c2 = hexa(a), hexa(b)
    lis = c2 if abs(lum(c1) - lum(c2)) > 0.25 else (CLAIR if lum(c1) < 0.5 else SOMBRE)
    yield 'd', peindre(id, c1, c2, lis)
    yield 'e', peindre(id, CLAIR if lum(c1) < 0.6 else SOMBRE, c1, c1)

if __name__ == '__main__':
    args = sys.argv[1:]; monde = '--monde' in args; ids = [a for a in args if not a.startswith('--')]
    L = json.loads(subprocess.run(['node', '-e', JS, 'monde' if monde else 'europe'], cwd=R, capture_output=True, text=True, check=True).stdout); n = 0
    for id, ligue, a, b in L:
        if (ids and id not in ids) or (not ids and ligue == 'reserve'): continue
        for s, im in maillots(id, a, b): im.save(os.path.join(R, 'images/qm27/maillots', f'{id}-{s}.webp'), 'WEBP', quality=84, method=6)
        n += 1
    print('maillots', n, 'équipes × 2')
