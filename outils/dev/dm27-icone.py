# mon-ecran-version: e59bed0e
# DM27 : icônes de l'appli (icones/dm27-180|192|512.png). Usage : python3 outils/dev/dm27-icone.py
# Fond bois du thème Grimoire, rond de terrain vert, ballon blanc à pentagones, liseré or.
import math, os
from PIL import Image, ImageDraw
ici = os.path.dirname(os.path.abspath(__file__)); racine = os.path.dirname(os.path.dirname(ici))
def icone(px):
    S = px * 4; im = Image.new('RGB', (S, S), '#1f150f'); d = ImageDraw.Draw(im)
    c = S / 2
    d.ellipse([S*0.08, S*0.08, S*0.92, S*0.92], fill='#2e4a3b', outline='#d4a23a', width=int(S*0.025))
    # lignes du terrain
    d.line([S*0.08, c, S*0.92, c], fill='#3f6650', width=int(S*0.012)); d.ellipse([c-S*0.16, c-S*0.16, c+S*0.16, c+S*0.16], outline='#3f6650', width=int(S*0.012))
    r = S * 0.25; d.ellipse([c-r, c-r, c+r, c+r], fill='#f2e4c4', outline='#1f150f', width=int(S*0.012))
    def penta(cx, cy, rr, rot):
        pts = [(cx + rr*math.cos(rot + k*2*math.pi/5), cy + rr*math.sin(rot + k*2*math.pi/5)) for k in range(5)]; d.polygon(pts, fill='#1f150f')
    penta(c, c, r*0.34, -math.pi/2)
    for k in range(5):
        a = -math.pi/2 + k*2*math.pi/5; penta(c + r*0.82*math.cos(a), c + r*0.82*math.sin(a), r*0.24, a + math.pi)
    d.ellipse([c-r, c-r, c+r, c+r], outline='#1f150f', width=int(S*0.014))
    return im.resize((px, px), Image.LANCZOS)
for px in (180, 192, 512): icone(px).save(os.path.join(racine, 'icones', f'dm27-{px}.png'), optimize=True)
print('icônes DM27 écrites')
