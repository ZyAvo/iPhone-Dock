#!/usr/bin/env python3
# mon-ecran-version: 643adf02
"""QM27 (v207) — maillots repeints dans le jeu, sponsors et équipementiers brodés, icônes de la planche n° 55.
1. Gabarits : 26 modèles dessinés sur le maillot uni de v99 (qm27-maillots-modeles.npz, modèle 0), chacun avec sa zone sponsor
   (y 35 à 50, torse x 24,5 à 71,5, pleine et nette), en manches longues et courtes → images/qm27/maillots/gabarits-a.png
   (R, V, B = parts de couleur 1, 2 et liseré, sur 170) et gabarits-b.png (R = gris fixe, V = opacité). Grille de 13 × 4 cases de 96 px :
   cases 0 à 25 manches longues, 26 à 51 manches courtes, dans l'ordre de MODELES.
2. Planches ChatGPT (dossier donné) :
   icones.png (4 × 3) → images/qm27/icones/<nom>.webp (64 px)
   sponsors-a.png, sponsors-b.png (3 × 5, noir sur blanc) → images/qm27/sponsors/maillot/NN.png (logo complet, 128 px de large au plus)
     et NN-p.png (pictogramme seul) : masques en niveaux de gris, blanc = fil
   sponsors-medaillons.png (5 × 2) → images/qm27/sponsors/21.webp à 30.webp (160 px)
   equip-logos.png (ligne du haut : 5 pictogrammes) → images/qm27/equipementiers/<id>-p.png
   equip-medaillons.png (5 × 1) → images/qm27/equipementiers/<id>.webp (160 px)
Usage : python3 outils/dev/qm27-maillots-v207.py <dossier des planches> [--apercu fichier.png]"""
import sys, os, json, hashlib, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ICI = os.path.dirname(os.path.abspath(__file__)); R = os.path.normpath(os.path.join(ICI, '..', '..')); IMG = os.path.join(R, 'images', 'qm27')
S, F = 96, 4
M0 = np.load(os.path.join(ICI, 'qm27-maillots-modeles.npz'))['m'].astype(float)
BASE = M0[0]
yy, xx = (np.mgrid[0:S * F, 0:S * F] + 0.5) / F
up = lambda x: np.repeat(np.repeat(x, F, 0), F, 1)
down = lambda X: X.reshape(S, F, S, F, X.shape[-1]).mean((1, 3))
cx = 48
T = (xx > 24.5) & (xx < 71.5); MA = ~T; Y0, Y1 = 35, 50; ZR = T & (yy > Y0) & (yy < Y1)
# id, nom, masque de la couleur 2, zone sponsor en couleur 2 ?
MODELES = [
 ('uni', 'Uni', np.zeros_like(T), 0),
 ('manches', 'Manches', MA, 0),
 ('rayures', 'Rayures', T & (((xx - 27) % 10) < 5), 0),
 ('fines', 'Fines rayures', T & (((xx - 26) % 5) < 1.4), 0),
 ('cerceaux', 'Cerceaux', ((yy - 14) % 12) < 6, 1),
 ('mariniere', 'Marinière', ((yy - 14) % 5) < 1.8, 0),
 ('poitrine', 'Bande poitrine', T & (yy > Y0) & (yy < Y1), 1),
 ('filets', 'Deux filets', T & ((abs(yy - (Y0 - 1.6)) < 1.1) | (abs(yy - (Y1 + 1.6)) < 1.1)), 0),
 ('echarpe', 'Écharpe basse', T & (abs((xx - cx) - (yy - 66) * 1.1) < 5) & (yy > 52), 0),
 ('chevron', 'Chevron bas', T & (abs(yy - (64 - abs(xx - cx) * 0.45)) < 3.5), 0),
 ('empiecement', 'Empiècement', yy < 33.5, 0),
 ('epaules', 'Épaules', ((yy < 30) & (abs(xx - cx) > 9)) | (MA & (yy < 40)), 0),
 ('raglan', 'Raglan', MA | ((yy < 34) & ((abs(xx - cx) - 12) > (yy - 14) * 0.9)), 0),
 ('cotes', 'Côtés', T & ((xx < 33) | (xx > 63)), 0),
 ('plastron', 'Plastron', T & (abs(xx - cx) < 14) & (yy > 22), 1),
 ('bande', 'Bande centrale', T & (abs(xx - cx) < 5), 0),
 ('double', 'Double bande', T & ((abs(xx - 43) < 2.2) | (abs(xx - 53) < 2.2)), 0),
 ('moitie', 'Moitié', xx > cx, 0),
 ('croix', 'Croix nordique', T & ((abs(xx - 40) < 4.5) | ((yy > Y0) & (yy < Y1))), 1),
 ('damier', 'Damier bas', T & (yy > 52) & ((((xx - 24) // 7).astype(int) + ((yy - 52) // 7).astype(int)) % 2 == 1), 0),
 ('losanges', 'Losanges bas', T & (yy > 53) & ((abs(((xx - cx + 4.5) % 9) - 4.5) / 4.5 + abs(yy - 61) / 6) < 1), 0),
 ('arlequin', 'Arlequin manches', MA & (((xx / 6 + yy / 8) % 2 < 1) ^ ((xx / 6 - yy / 8) % 2 < 1)), 0),
 ('ceinture', 'Ceinture', T & (yy > 68) & (yy < 76), 0),
 ('cerceauxbas', 'Cerceaux bas', T & (yy > 52) & (((yy - 52) % 8) < 4), 0),
 ('bandesmanche', 'Bandes de manche', MA & (((xx < 24.5) & ((abs((xx - 7) - (yy - 40) * -0.25) % 4) < 1.2)) | ((xx > 71.5) & (abs((xx - 89) - (yy - 40) * 0.25) % 4 < 1.2))) & (yy > 26) & (yy < 70), 0),
 ('degrade', 'Dégradé de rayures', T & (((xx - 26) % 7) < (3.5 * np.clip((yy - 50) / 25, 0, 1))) & (yy > 52), 0),
]
# modèle d'origine (v99, 12 modèles) → modèle v207 le plus proche
ORIGINE = ['uni', 'manches', 'rayures', 'fines', 'echarpe', 'moitie', 'cerceaux', 'chevron', 'epaules', 'bande', 'croix', 'cotes']

def modele(masque, zone2):
    p = np.where(ZR, bool(zone2), masque)
    X = up(BASE).copy(); w = X[..., 0].copy(); al = X[..., 6] > 60; pm = p & al
    X[..., 1] = np.where(pm, w, 0); X[..., 0] = np.where(pm, 0, w)
    interieur = nd.binary_erosion(al, iterations=2 * F)
    e = ((nd.binary_dilation(pm, iterations=3) ^ pm) | (nd.binary_dilation(~pm & al, iterations=3) ^ (~pm & al))) & al & interieur
    X[e, 0] *= 0.78; X[e, 1] *= 0.78   # couture
    return X

def courtes(X, coupe=47, g=24, d=73, pente=0.55):
    X = X.copy(); bras = (xx < g) | (xx > d)
    lim = coupe - np.where(xx < g, (g - xx) * pente, (xx - d) * pente); dist = (yy - lim) / np.sqrt(1 + pente ** 2)
    al = X[..., 6] > 60
    out = bras & (dist > 0); cuff = bras & al & (dist > -3.4) & (dist <= -1.1); trait = bras & al & (dist > -1.1) & (dist <= 0)
    X[out] = 0
    X[cuff, :6] = 0; X[cuff, 2] = 160
    X[trait, :6] = 0; X[trait, 3:6] = 28
    return X

def gabarits():
    L = [down(modele(m, z)) for _, _, m, z in MODELES]
    L += [down(courtes(modele(m, z))) for _, _, m, z in MODELES]
    A = np.zeros((4 * S, 13 * S, 3)); B = np.zeros((4 * S, 13 * S, 3))
    for i, x in enumerate(L):
        r, c = divmod(i, 13)
        A[r * S:(r + 1) * S, c * S:(c + 1) * S] = x[..., :3]
        B[r * S:(r + 1) * S, c * S:(c + 1) * S, 0] = x[..., 3:6].mean(-1)
        B[r * S:(r + 1) * S, c * S:(c + 1) * S, 1] = np.clip(x[..., 6], 0, 170) / 170 * 255
    d = os.path.join(IMG, 'maillots'); os.makedirs(d, exist_ok=True)
    Image.fromarray(np.clip(A, 0, 255).round().astype(np.uint8), 'RGB').save(os.path.join(d, 'gabarits-a.png'))
    Image.fromarray(np.clip(B, 0, 255).round().astype(np.uint8), 'RGB').save(os.path.join(d, 'gabarits-b.png'))
    return L

def origines():
    """modèle d'origine de chaque club et sélection (même tirage que qm27-maillots.py)"""
    js = """const fs=require('fs'),vm=require('vm'),c={console,Math,Date,JSON};c.globalThis=c;vm.createContext(c);
for(const f of ['qm27-donnees.js','qm27-monde.js'])if(fs.existsSync(f))vm.runInContext(fs.readFileSync(f,'utf8'),c);
const L=[...c.QMD.CLUBS.map(x=>x[0]),...Object.keys(c.QMD.NATIONS||{}),...(c.QMW?c.QMW.CLUBS.map(x=>x[0]):[]),...(c.QMW?Object.keys(c.QMW.NATIONS):[])];console.log(JSON.stringify([...new Set(L)]))"""
    ids = json.loads(subprocess.run(['node', '-e', js], cwd=R, capture_output=True, text=True, check=True).stdout)
    return {i: MODELES_ID.index(ORIGINE[int(hashlib.md5(('maillot' + i).encode()).hexdigest(), 16) % 12]) for i in ids}
MODELES_ID = [m[0] for m in MODELES]

# ---------- planches ----------
def decouper(fichier, cols, rows, sorties, seuil=26, marge=0.04):
    """comme qm27-decoupe6.py : composantes dont le centre tombe dans la case"""
    a = np.asarray(Image.open(fichier).convert('RGB')).astype(np.int16); H, W = a.shape[:2]
    ref = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0)
    dist = np.sqrt(((a - ref) ** 2).sum(-1)); fg = dist > seuil
    lab, N = nd.label(fg); t = nd.sum(fg, lab, range(1, N + 1)); cent = nd.center_of_mass(fg, lab, range(1, N + 1)); cases = {}
    for k in range(N):
        if t[k] < 25: continue
        cy, cx_ = cent[k]; cases.setdefault((min(rows - 1, int(cy // (H / rows))), min(cols - 1, int(cx_ // (W / cols)))), []).append(k + 1)
    for i, (chemin, cote) in enumerate(sorties):
        if not chemin: continue
        m0 = np.isin(lab, cases.get(divmod(i, cols), [])); m = nd.binary_fill_holes(m0); tr, nt = nd.label(m & ~m0)
        for h in range(1, nt + 1):
            z = tr == h
            if np.median(dist[z]) < 9: m[z] = False
        ys, xs = np.nonzero(m); assert len(ys), f'{fichier} : case {i} vide'
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        al = np.where(m, 255.0, 0.0); bord = m & nd.binary_dilation(~m, iterations=2); al[bord] = np.clip((dist[bord] - 8) / 40, 0, 1) * 255
        img = Image.fromarray(np.dstack([a.astype(np.uint8), al.astype(np.uint8)])[y0:y1, x0:x1], 'RGBA'); c = max(img.size); pad = int(c * marge)
        sq = Image.new('RGBA', (c + 2 * pad, c + 2 * pad), (0, 0, 0, 0)); sq.paste(img, ((sq.width - img.width) // 2, (sq.height - img.height) // 2), img)
        os.makedirs(os.path.dirname(chemin), exist_ok=True)
        sq.resize((cote, cote), Image.LANCZOS).save(chemin, 'WEBP', quality=88, method=6)

def encre(z):
    return np.clip((235 - z) / 200, 0, 1)

def masque(al, larg, haut, chemin):
    im = Image.fromarray((al * 255).astype(np.uint8), 'L'); im.thumbnail((larg, haut), Image.LANCZOS)
    os.makedirs(os.path.dirname(chemin), exist_ok=True); im.save(chemin)

def pictogramme(al):
    """sépare le pictogramme (à gauche) du nom (à droite) : le nom commence au premier caractère, à droite du plus gros morceau
    du dessin, dont la hauteur ressemble à celle des lettres de la partie droite"""
    m = al > 0.35; lab, N = nd.label(m); W = al.shape[1]
    ob = nd.find_objects(lab); aire = nd.sum(m, lab, range(1, N + 1))
    info = [(o[1].start, o[1].stop, o[0].stop - o[0].start, (o[0].start + o[0].stop) / 2) for o in ob]
    g = int(np.argmax(aire)); fin = info[g][1]
    # repère des lettres : les morceaux du dernier quart (toujours du texte)
    der = [(h, yc) for x0, x1, h, yc in info if x0 >= 0.75 * W]
    hl = float(np.median([h for h, _ in der])) if der else 0
    ligne = lambda yc: any(abs(yc - y2) < 0.45 * hl for _, y2 in der)
    lettre = lambda x0, x1, h, yc: hl and 0.6 * hl <= h <= 1.35 * hl and (x1 - x0) <= 1.3 * hl and ligne(yc)
    lettres = [x0 for x0, x1, h, yc in info if x0 >= fin - 2 and lettre(x0, x1, h, yc)]
    xs = min(lettres) if lettres else W
    garde = np.zeros_like(m)
    for k, (x0, x1, h, yc) in enumerate(info):
        if x0 < xs - 1: garde |= lab == k + 1
    p = nd.binary_dilation(garde, iterations=3); al2 = al * p
    ys, xs_ = np.nonzero(al2 > 0.05); return al2[ys.min():ys.max() + 1, xs_.min():xs_.max() + 1]

def logos_nb(fichier, cols, rows, debut, dossier):
    """chaque tache d'encre (élargie pour regrouper lettres et traits) va dans la case de son centre"""
    a = np.asarray(Image.open(fichier).convert('L')).astype(float); H, W = a.shape
    ink = a < 128; bl, N = nd.label(nd.binary_dilation(ink, iterations=7))
    cent = nd.center_of_mass(ink, bl, range(1, N + 1)); taille = nd.sum(ink, bl, range(1, N + 1)); cases = {}
    for k in range(N):
        if taille[k] < 30: continue
        cy, cx_ = cent[k]; cases.setdefault((min(rows - 1, int(cy // (H / rows))), min(cols - 1, int(cx_ // (W / cols)))), []).append(k + 1)
    n = debut
    for r in range(rows):
        for c in range(cols):
            zone = np.isin(bl, cases.get((r, c), [])); al = encre(a) * zone
            ys, xs = np.nonzero(al > 0.05); al = al[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            masque(al, 128, 52, os.path.join(dossier, f'{n:02d}.png'))
            masque(pictogramme(al), 64, 48, os.path.join(dossier, f'{n:02d}-p.png')); n += 1

EQUIP = ['griffon', 'sylphe', 'fildor', 'runa', 'toison']
ICONES = ['cellule', 'caves', 'paris', 'rivalites', 'affaires', 'compos', 'synchro', 'vivier', 'mondial', 'infirmerie', 'caractere', 'stats']

def planches(P):
    j = lambda f: os.path.join(P, f)
    if os.path.exists(j('icones.png')):
        decouper(j('icones.png'), 4, 3, [(os.path.join(IMG, 'icones', n + '.webp'), 64) for n in ICONES]); print('icônes ok')
    d = os.path.join(IMG, 'sponsors', 'maillot')
    if os.path.exists(j('sponsors-a.png')): logos_nb(j('sponsors-a.png'), 3, 5, 1, d); print('sponsors A ok')
    if os.path.exists(j('sponsors-b.png')): logos_nb(j('sponsors-b.png'), 3, 5, 16, d); print('sponsors B ok')
    if os.path.exists(j('sponsors-medaillons.png')):
        decouper(j('sponsors-medaillons.png'), 5, 2, [(os.path.join(IMG, 'sponsors', f'{n}.webp'), 160) for n in range(21, 31)]); print('médaillons sponsors ok')
    e = os.path.join(IMG, 'equipementiers')
    if os.path.exists(j('equip-logos.png')):
        a = np.asarray(Image.open(j('equip-logos.png')).convert('L')).astype(float); H, W = a.shape
        for k, n in enumerate(EQUIP):
            z = a[int(H * 0.15):int(H * 0.55), int(k * W / 5):int((k + 1) * W / 5)]; ys, xs = np.nonzero(z < 128)
            masque(encre(z[ys.min():ys.max() + 1, xs.min():xs.max() + 1]), 64, 56, os.path.join(e, n + '-p.png'))
        print('équipementiers ok')
    if os.path.exists(j('equip-medaillons.png')):
        decouper(j('equip-medaillons.png'), 5, 1, [(os.path.join(e, n + '.webp'), 160) for n in EQUIP]); print('médaillons équipementiers ok')

if __name__ == '__main__':
    L = gabarits(); print('gabarits ok :', len(L))
    o = origines(); json.dump(o, open('/tmp/qm27-origines.json', 'w')); print('origines :', len(o))
    if len(sys.argv) > 1 and not sys.argv[1].startswith('--'): planches(sys.argv[1])
