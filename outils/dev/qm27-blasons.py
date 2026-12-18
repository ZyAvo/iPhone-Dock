#!/usr/bin/env python3
# mon-ecran-version: c75343b1
"""QM27 (v108, Série 4 en v110) — redécoupe les blasons des clubs à partir des planches ChatGPT d'origine (blasons-1.png à blasons-4.png, 4 × 3,
dans l'ordre de QMD.CLUBS), sans les rogner : chaque blason est repéré en entier (composantes connexes sur le fond clair),
quelle que soit sa place dans la case, puis détouré (fond transparent, bord adouci) et centré dans un carré de 192 px.
v198 : aussi les planches des clubs du monde (blasons-monde-01.png…) ; v201 : nouvelle série d'Europe (blasons-europe-01.png…). À lancer à la racine du dépôt.
Usage : python3 outils/dev/qm27-blasons.py <dossier des planches> [dossier de sortie, défaut images/qm27/blasons]"""
import sys, os, re
import numpy as np
from PIL import Image
from scipy import ndimage as nd

A = sys.argv[1]; O = sys.argv[2] if len(sys.argv) > 2 else 'images/qm27/blasons'
PLANCHES = [
    ['bath', 'york', 'canterbury', 'glastonbury', 'whitby', 'norwich', 'oxford', 'inverness', 'aberdeen', 'stirling', 'conwy', 'swansea'],
    ['aberystwyth', 'galway', 'cork', 'dublin', 'rennes', 'paris', 'lyon', 'carcassonne', 'nantes', 'strasbourg', 'besancon', 'brest'],
    ['toulouse', 'bordeaux', 'marseille', 'poitiers', 'lille', 'montpellier', 'reims', 'grenoble', 'benevento', 'perugia', 'venezia', 'milano'],
    ['torino', 'arezzo', 'napoli', 'roma', 'firenze', 'palermo', 'bologna', 'genova', 'verona', 'trieste', 'bari', 'bergamo'],
    # v110 : Série 4, les 36 clubs de v106 (motifs tirés des légendes des villes ; ordre des prompts de la Série 4)
    ['goteborg', 'oslo', 'kobenhavn', 'stockholm', 'trondheim', 'odense', 'aarhus', 'akureyri', 'tromso', 'uppsala', 'bergen', 'tampere'],
    ['helsinki', 'turku', 'reykjavik', 'malmo', 'berlin', 'koln', 'munchen', 'hamburg', 'salzburg', 'wien', 'praha', 'brno'],
    ['krakow', 'warszawa', 'gdansk', 'antwerpen', 'bruxelles', 'amsterdam', 'utrecht', 'luxembourg', 'toledo', 'madrid', 'barcelona', 'sevilla'],
    # v193 : clubs rebaptisés ou nouvelles villes (prompts dans Drive CLAUDE › QM27-001 › Depot)
    ['bath', 'york', 'liverpool', 'london', 'edinburgh', 'cardiff', None, 'barcelona', 'toledo', 'malmo', 'koln', 'krakow'],
    ['bruxelles', 'luxembourg'],   # v197 : None = case écartée (Toulouse : une oie au lieu de la reine aux pieds d'oie)
]
# v198 : clubs du monde (blasons-monde-01.png à -16.png, 12 par planche, dans l'ordre de CLUBS de qm27-monde.js) ; la liste est lue dans ce fichier
MONDE = re.findall(r"^  \['([a-z]+)', ", open('qm27-monde.js', encoding='utf8').read().split('const CLUBS = [')[1].split('\n];')[0], re.M)
# v201 : nouvelle série d'Europe (blasons-europe-01.png à -06.png, prompts n° 42 à 47, ordre des lignes « Pour mémoire ») ; passe après les anciennes planches
EUROPE = [
    ['bath', 'cardiff', 'london', 'aberdeen', 'liverpool', 'york', 'whitby', 'glastonbury', 'edinburgh', 'oxford', 'inverness', 'conwy'],
    ['aberystwyth', 'milano', 'paris', 'rennes', 'bordeaux', 'lyon', 'galway', 'marseille', 'dublin', 'toulouse', 'venezia', 'cork'],
    ['torino', 'madrid', 'stockholm', 'firenze', 'goteborg', 'malmo', 'toledo', 'sevilla', 'napoli', 'uppsala', 'barcelona', 'roma'],
    ['trondheim', 'oslo', 'akureyri', 'odense', 'kobenhavn', 'helsinki', 'bergen', 'reykjavik', 'turku', 'aarhus', 'tromso', 'tampere'],
    ['gdansk', 'krakow', 'berlin', 'munchen', 'hamburg', 'koln', 'wien', 'rotterdam', 'amsterdam', 'warszawa', 'antwerpen', 'bruxelles'],
    ['brno', 'swansea', 'norwich', 'praha', 'canterbury', 'luxembourg', 'utrecht', 'stirling', 'salzburg'],
]
COTE, MARGE = 192, 0.04

def blasons(path, n):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.int16)
    ref = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0)
    dist = np.sqrt(((a - ref) ** 2).sum(-1))
    fg = dist > 30
    lab, N = nd.label(fg); tailles = nd.sum(fg, lab, range(1, N + 1)); boites = nd.find_objects(lab)
    hcase = a.shape[0] / (3 if n > 8 else 1)   # 3 rangées par planche (v197 : une seule pour la planche 9, deux grands blasons)
    figs = []
    for k in sorted(range(N), key=lambda k: -tailles[k]):
        if len(figs) >= n or tailles[k] < 0.15 * tailles.max() / max(1, round((boites[k][0].stop - boites[k][0].start) / hcase)): break
        mk = lab == k + 1; sy = boites[k][0]; nb = max(1, round((sy.stop - sy.start) / hcase))
        coupes = [sy.start]   # v110 : des blasons qui se touchent d'une rangée à l'autre (Série 4) sont séparés à la ligne la plus fine
        for c in range(1, nb):
            prev = sy.start + c * (sy.stop - sy.start) / nb; lo, hi = int(prev - hcase * 0.2), int(prev + hcase * 0.2)
            prof = mk[lo:hi].sum(1); coupes.append(lo + int(np.argmin(prof)))
        coupes.append(sy.stop)
        for y0, y1 in zip(coupes[:-1], coupes[1:]):
            m = mk.copy(); m[:y0] = False; m[y1:] = False
            m = nd.binary_fill_holes(m)   # l'intérieur clair du blason (fumée, fantôme, plumes) reste dedans
            ys, xs = np.nonzero(m); figs.append((ys.min(), xs.min(), m))
    assert len(figs) == n, f'{len(figs)} blasons trouvés au lieu de {n}'
    hmed = np.median([f[2].any(1).sum() for f in figs])
    figs.sort(key=lambda t: t[0]); rangs, cur = [], []
    for t in figs:
        if cur and t[0] - cur[0][0] > hmed * 0.5: rangs.append(cur); cur = []
        cur.append(t)
    rangs.append(cur)
    return a, dist, [m for r in rangs for (_, _, m) in sorted(r, key=lambda t: t[1])]

def ecrire(a, dist, m, nom):
    ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    alpha = np.where(m, 255.0, 0.0)
    bord = m & nd.binary_dilation(~m, iterations=2)   # liseré adouci selon l'écart au fond
    alpha[bord] = np.clip((dist[bord] - 10) / 40, 0, 1) * 255
    rgba = np.dstack([a.astype(np.uint8), alpha.astype(np.uint8)])[y0:y1, x0:x1]
    img = Image.fromarray(rgba, 'RGBA'); c = max(img.size); pad = int(c * MARGE)
    carre = Image.new('RGBA', (c + 2 * pad, c + 2 * pad), (0, 0, 0, 0))
    carre.paste(img, ((carre.width - img.width) // 2, (carre.height - img.height) // 2), img)
    os.makedirs(O, exist_ok=True)
    carre.resize((COTE, COTE), Image.LANCZOS).save(os.path.join(O, nom + '.webp'), 'WEBP', quality=86, method=6)

for f, noms in [(f'blasons-{i + 1}.png', L) for i, L in enumerate(PLANCHES)] + [(f'blasons-monde-{i // 12 + 1:02d}.png', MONDE[i:i + 12]) for i in range(0, len(MONDE), 12)] + [(f'blasons-europe-{i + 1:02d}.png', L) for i, L in enumerate(EUROPE)]:
    p = os.path.join(A, f)
    if not os.path.exists(p): continue   # on peut ne passer que certaines planches
    a, dist, L = blasons(p, len(noms))
    for nom, m in zip(noms, L):
        if nom: ecrire(a, dist, m, nom)
    print(f, 'ok')
