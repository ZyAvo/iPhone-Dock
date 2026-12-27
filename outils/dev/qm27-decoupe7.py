#!/usr/bin/env python3
# mon-ecran-version: 9c7806cb
"""QM27 (v197) — visuels du 16/12/2026 : plats d'Europe, emblèmes des nations du monde, portraits d'Afrique et d'Asie, produits des Caves.
- plats-193.png (4 × 3) → buvette/l_<club>.webp (112 px) ; v209 et v211 : plats-monde-1.png à -16.png (4 × 3, sauf la 7 en 3 × 4, PLATS_MONDE) → idem ; emblemes-monde-1.png à -4.png (4 × 4) → emblemes/<CODE>.webp (128 px) ;
- visages-afrique-1..3.png et visages-asie-1..3.png (5 × 4) → visages/<n|a><groupe>-<i>.webp (160 px) : n = Afrique et Caraïbes, a = Asie de
  l'Est et du Sud-Est ; planche 1 : 10 f1 puis 10 f2 ; planche 2 : 10 h1 puis 10 h2 ; planche 3 : 10 h3, 5 hs, 5 fs ;
- v198 : trophees-monde-1.png (4 × 3) et -2.png (4 × 2) → trophees/coupe-<clé>.webp (192 px) ;
- caves-objets.png (5 × 2, ordre de QMK.ORDRE) → caves/<produit>.webp (128 px) ;
- v201 : trophees-europe.png (3 × 2 : bi la sc ce eu ln) ; embleme-ARG.png ; visages-sud-1..3.png (m… = monde latin, Maghreb, Moyen-Orient, Inde,
  mêmes groupes que l'Afrique).
Fonctions reprises de qm27-decoupe6.py (decouper) et qm27-decoupe2.py (personnages, portrait). Une planche absente est sautée.
Usage : python3 outils/dev/qm27-decoupe7.py <dossier des planches> [dossier images, défaut images/qm27]"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A = sys.argv[1]; O = sys.argv[2] if len(sys.argv) > 2 else 'images/qm27'

def decouper(fichier, cols, rows, sorties, seuil=26, marge=0.04, pose=False, ajoure=(), poussiere=25, plats=False, anses=()):   # pose : objet posé en bas de son carré (socles des coupes alignés) ; ajoure : cases aux petits creux fins à rendre transparents (cordes, fougère), pas pour un sujet blanc
    a = np.asarray(Image.open(os.path.join(A, fichier)).convert('RGB')).astype(np.int16); H, W = a.shape[:2]
    ref = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0)
    dist = np.sqrt(((a - ref) ** 2).sum(-1)); fg = dist > seuil
    # v211, plats=True : une volute de vapeur détachée va au plat qui est dessous, même si elle déborde dans la rangée du dessus ; aucun creux n'est percé
    # (riz blanc, œuf, crème, proches de la couleur du fond), sauf les anses des cases `anses` (creux de plus de 400 px)
    lab, N = nd.label(fg); t = nd.sum(fg, lab, range(1, N + 1)); cent = nd.center_of_mass(fg, lab, range(1, N + 1)); cases = {}
    if plats:
        bo = nd.find_objects(lab); gros = [k for k in range(N) if t[k] > 12000]; assert len(gros) == cols * rows, f'{fichier} : {len(gros)} plats trouvés'
        def ecart(k, g):   # distance de la volute k au cadre du plat g ; un plat situé au-dessus compte quatre fois plus
            (cy, cx), (sy, sx) = cent[k], bo[g]; dx = max(sx.start - cx, cx - sx.stop, 0); return dx + max(sy.start - cy, 0) + 4 * max(cy - sy.stop, 0)
        for k in range(N):
            if k not in gros and t[k] >= poussiere: cent[k] = cent[min(gros, key=lambda g: ecart(k, g))]
    for k in range(N):
        if t[k] < poussiere: continue
        cy, cx = cent[k]; cases.setdefault((min(rows - 1, int(cy // (H / rows))), min(cols - 1, int(cx // (W / cols)))), []).append(k + 1)
    for i, (chemin, cote) in enumerate(sorties):
        if not chemin: continue
        m0 = np.isin(lab, cases.get(divmod(i, cols), [])); m = nd.binary_fill_holes(m0); tr, nt = nd.label(m & ~m0)
        for h in range(1, nt + 1):
            z = tr == h
            if (i in anses and z.sum() > 400 if plats else True) and np.median(dist[z]) < (18 if i in ajoure else 9): m[z] = False
        ys, xs = np.nonzero(m); assert len(ys), f'{fichier} : case {i} vide'
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        al = np.where(m, 255.0, 0.0); bord = m & nd.binary_dilation(~m, iterations=2); al[bord] = np.clip((dist[bord] - 8) / 40, 0, 1) * 255
        img = Image.fromarray(np.dstack([a.astype(np.uint8), al.astype(np.uint8)])[y0:y1, x0:x1], 'RGBA'); c = max(img.size); pad = int(c * marge)
        sq = Image.new('RGBA', (c + 2 * pad, c + 2 * pad), (0, 0, 0, 0)); sq.paste(img, ((sq.width - img.width) // 2, sq.height - pad - img.height if pose else (sq.height - img.height) // 2), img)
        os.makedirs(os.path.dirname(os.path.join(O, chemin)), exist_ok=True)
        sq.resize((cote, cote), Image.LANCZOS).save(os.path.join(O, chemin), 'WEBP', quality=88, method=6)
    print(fichier, 'ok')
def personnages(im, n):
    a = np.asarray(im).astype(int)
    ref = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0)
    m = np.abs(a - ref).sum(2) > 30
    lab, N = nd.label(m); tailles = nd.sum(m, lab, range(1, N + 1)); boites = nd.find_objects(lab)
    gros = [k for k in range(N) if tailles[k] > 9000]
    hmed = np.median([boites[k][0].stop - boites[k][0].start for k in gros])
    figs = []   # (masque, y0, x0)
    for k in gros:
        sy, sx = boites[k]; mk = lab == k + 1
        h = sy.stop - sy.start
        if h > hmed * 1.5:   # deux personnages collés l'un au-dessus de l'autre : on coupe à la ligne la plus fine
            prof = mk[sy, sx].sum(1); lo, hi = int(h * 0.3), int(h * 0.7)
            c = sy.start + lo + int(np.argmin(prof[lo:hi]))
            haut = mk.copy(); haut[c:] = False; bas = mk.copy(); bas[:c] = False
            figs += [haut, bas]
        else: figs.append(mk)
    assert len(figs) == n, (len(figs), n)
    # petits morceaux détachés (mèches, reflets) : rattachés au personnage le plus proche
    cent = [nd.center_of_mass(f) for f in figs]
    for k in range(N):
        if k in gros or tailles[k] < 4: continue
        cy, cx = nd.center_of_mass(lab == k + 1)
        d = [abs(cy - y) + abs(cx - x) for (y, x) in cent]; figs[int(np.argmin(d))] |= lab == k + 1
    # ordre de lecture : par rangée (haut des têtes), puis de gauche à droite
    info = []
    for f in figs:
        ys, xs = np.nonzero(f); info.append((ys.min(), xs.min(), f))
    info.sort(key=lambda t: t[0]); rangs, cur = [], []
    for t in info:
        if cur and t[0] - cur[0][0] > hmed * 0.5: rangs.append(cur); cur = []
        cur.append(t)
    rangs.append(cur)
    return ref, [f for r in rangs for (_, _, f) in sorted(r, key=lambda t: t[1])]
def portrait(im, ref, f, cote=160):
    a = np.asarray(im).copy()
    garde = nd.binary_dilation(nd.binary_fill_holes(f), iterations=3)
    a[~garde] = ref.astype(np.uint8)
    ys, xs = np.nonzero(f); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    s = int(max(y1 - y0, x1 - x0) * 0.9); cx, cy = (x0 + x1) // 2, y0 - int(s * 0.03) + s // 2   # cadré sur la tête, épaules rognées en bas
    fond = Image.new('RGB', (s, s), tuple(int(v) for v in ref))
    src = Image.fromarray(a); bx, by = cx - s // 2, cy - s // 2
    fond.paste(src.crop((max(0, bx), max(0, by), min(im.width, bx + s), min(im.height, by + s))), (max(0, -bx), max(0, -by)))
    return fond.resize((cote, cote), Image.LANCZOS)
def la(f): return os.path.exists(os.path.join(A, f))
PLATS = ['cardiff', 'edinburgh', 'liverpool', 'london', 'dublin', 'madrid', 'odense', 'turku', 'warszawa', 'amsterdam', 'rotterdam', 'praha']
if la('plats-193.png'): decouper('plats-193.png', 4, 3, [(f'buvette/l_{k}.webp', 112) for k in PLATS], marge=0.02)
# v209 : plats du monde (prompts n° 61 à 63), les 12 clubs les plus réputés de chaque continent hors d'Europe
PLATS_MONDE = {'plats-monde-1.png':'mexico saopaulo newyork rio buenosaires toronto montreal guadalajara bogota medellin santiago seattle',
  'plats-monde-2.png':'cairo johannesburg casablanca lagos capetown alger carthage abidjan kinshasa marrakech alexandria accra',
  'plats-monde-3.png':'tokyo melbourne sydney beijing seoul mumbai auckland kyoto dubai osaka delhi bangkok',
  # v211 : les 156 autres (prompts n° 64 à 76), par réputation dans chaque continent ; la 16 réunit les 4 derniers de chacun
  'plats-monde-4.png':'vancouver quito montevideo caracas neworleans cali guayaquil rosario quebec salem barranquilla habana',
  'plats-monde-5.png':'sanjose cusco florianopolis panama valparaiso asuncion kingston oaxaca maracaibo lapaz mendoza guatemala',
  'plats-monde-6.png':'santodomingo merida manaus sansalvador portofspain antigua nazca cartago copan meridave bariloche montegobay',
  'plats-monde-7.png':'xela barquisimeto santiagocuba potosi ciudaddeleste santiagodom colon iquitos salto manta piriapolis limon',
  'plats-monde-8.png':'dakar nairobi douala durban kumasi yaounde luanda addisabeba fes oran kano lubumbashi',
  'plats-monde-9.png':'brazzaville benincity luxor bamako mombasa tanger libreville harare lusaka constantine sousse saintlouis',
  'plats-monde-10.png':'zanzibar djerba enugu yamoussoukro pointenoire kairouan capecoast polokwane aswan arusha kisangani portgentil',
  'plats-monde-11.png':'tombouctou kisumu victoriafalls thies foumban goma harar tamale limbe bahirdar malanje livingstone',
  'plats-monde-12.png':'tehran jakarta riyadh singapore kolkata wellington kualalumpur xian doha busan manila isfahan',
  'plats-monde-13.png':'christchurch hangzhou denpasar wuhan chennai jeddah adelaide fukuoka hanoi shiraz chiangmai yogyakarta',
  'plats-monde-14.png':'penang surabaya hobart gyeongju cebu suva jeju malacca sharjah rotorua danang alrayyan',
  'plats-monde-15.png':'papeete ulaanbaatar noumea portmoresby jurong yazd alula songkhla rasalkhaimah siquijor lautoka loei',
  'plats-monde-16.png':'izalco castro sanfernando yoro man franceville djanet impfondo moorea dalanzadgad goroka bourail'}
for f, L in PLATS_MONDE.items():
    if la(f): decouper(f, *((3, 4) if f == 'plats-monde-7.png' else (4, 3)), [(f'buvette/l_{k}.webp', 112) for k in L.split()], marge=0.02, plats=True, anses=[i for i, k in enumerate(L.split()) if k in ('harar', 'wellington', 'goroka')])   # v211 : la 7 est arrivée en 3 × 4
EMB = {1:'USA CAN CUB DOM JAM TRI MEX GUA CRC HON SLV PAN COL VEN ECU PER', 2:'BOL BRA ARG CHI URU PAR MAR ALG TUN EGY NGA GHA SEN CIV MLI CMR',
       3:'COD GAB CGO ANG RSA KEN ETH TAN ZIM ZAM CHN JPN KOR MGL VIE THA', 4:'INA MAS PHI SGP IND IRN UAE KSA QAT AUS NZL FIJ PNG NCL TAH'}
for n, L in EMB.items():
    if la(f'emblemes-monde-{n}.png'): decouper(f'emblemes-monde-{n}.png', 4, 4, [(f'emblemes/{k}.webp', 128) for k in L.split()], marge=0.02, ajoure=[10] if n == 4 else [])
# v198 : trophées du monde. Planche 1 : les 12 championnats ; planche 2 : coupes des clubs (am, af, ao), coupes des sélections (nam, naf, nao), Coupe du monde, Mondial des clubs
if la('trophees-monde-1.png'): decouper('trophees-monde-1.png', 4, 3, [(f'trophees/coupe-{k}.webp', 192) for k in 'ja qu ed lu dj an mo im lo na si bu'.split()], pose=True, poussiere=120)
if la('trophees-monde-2.png'): decouper('trophees-monde-2.png', 4, 2, [(f'trophees/coupe-{k}.webp', 192) for k in 'am af ao nam naf nao cm mc'.split()], pose=True, ajoure=[4], poussiere=120)
CAVES = ['humeur', 'teinture', 'parole', 'fortune', 'soin', 'chants', 'feu', 'meteo', 'malefice', 'espion']
if la('caves-objets.png'):   # rogné à 936 px : la séparation des rangées tombe à 468, au-dessus des étincelles de la fusée
    Image.open(os.path.join(A, 'caves-objets.png')).convert('RGB').crop((0, 0, 1536, 936)).save(os.path.join(A, 'caves-objets-r.png'))
    decouper('caves-objets-r.png', 5, 2, [(f'caves/{k}.webp', 128) for k in CAVES], marge=0.02)
# v201 : nouvelle série d'Europe (prompt n° 48) et emblème de l'Argentine (n° 40)
if la('trophees-europe.png'): decouper('trophees-europe.png', 3, 2, [(f'trophees/coupe-{k}.webp', 192) for k in 'bi la sc ce eu ln'.split()], pose=True, poussiere=120)
if la('embleme-ARG.png'): decouper('embleme-ARG.png', 1, 1, [('emblemes/ARG.webp', 128)], marge=0.02)
for pre, nom in (('n', 'afrique'), ('a', 'asie'), ('m', 'sud')):
    for i, groupes in ((1, [('f1', 10), ('f2', 10)]), (2, [('h1', 10), ('h2', 10)]), (3, [('h3', 10), ('hs', 5), ('fs', 5)])):
        f = f'visages-{nom}-{i}.png'
        if not la(f): continue
        im = Image.open(os.path.join(A, f)).convert('RGB'); ref, figs = personnages(im, 20); j = 0
        for g, k in groupes:
            for z in range(k): portrait(im, ref, figs[j]).save(os.path.join(O, 'visages', f'{pre}{g}-{z}.webp'), 'WEBP', quality=80, method=6); j += 1
        print(f, 'ok')
