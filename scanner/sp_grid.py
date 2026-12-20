"""Leitura da 'Lista de Personagens' (tela com a grade de retratos e 'Nv. X').
Uma captura dá o nível de todos os personagens. O retrato é reconhecido por comparação
com retratos que o próprio usuário rotulou uma vez (sp_portraits.json)."""
import re, statistics
import numpy as np
from PIL import Image

PS = 24  # lado do retrato reduzido

def find_cards(words):
    """words: [(texto,x,y,w,h)]. Retorna [(cx, ty, nivel)] de cada 'Nv. X' achado."""
    out = []; ws = sorted(words, key=lambda w: (round(w[2] / 8), w[1]))
    for i, (t, x, y, w, h) in enumerate(ws):
        t2 = t.replace(' ', '')
        m = re.match(r'^[Nn][vVy]\.?(\d{1,2})$', t2)
        if m: out.append((x + w / 2, y, int(m.group(1)), h)); continue
        if re.match(r'^[Nn][vVy]\.?$', t2):
            for (t3, x3, y3, w3, h3) in ws[i + 1:i + 4]:
                if abs(y3 + h3 - (y + h)) < h * .8 and -h <= x3 - (x + w) < h * 2.5 and re.match(r'^\d{1,2}$', t3):
                    out.append(((x + x3 + w3) / 2, y, int(t3), h)); break
    out = [o for o in out if 1 <= o[2] <= 90]
    if len(out) < 2: return [], 0, 0
    xs = sorted(o[0] for o in out); ys = sorted(set(round(o[1] / 10) * 10 for o in out))
    dx = [b - a for a, b in zip(xs, xs[1:]) if b - a > 40]
    dy = [b - a for a, b in zip(ys, ys[1:]) if b - a > 40]
    colp = statistics.median(dx) if dx else 140
    rowp = statistics.median(dy) if dy else colp * 1.16
    # centros de coluna "encaixados" (o texto 'Nv. 1' fica deslocado do centro)
    x0 = min(xs); cols = sorted(set(round((o[0] - x0) / colp) for o in out))
    fixed = []
    for o in out:
        k = round((o[0] - x0) / colp)
        same = [p[0] for p in out if round((p[0] - x0) / colp) == k]
        fixed.append((statistics.median(same), o[1], o[2], o[3]))
    return fixed, colp, rowp

def portrait(img, cx, ty, colp, rowp):
    box = (int(cx - .22 * colp), int(ty - .55 * rowp), int(cx + .36 * colp), int(ty - .05 * rowp))
    return img.crop(box)

def vec(im):
    a = np.asarray(im.convert('RGB').resize((PS, PS), Image.BILINEAR)).astype(float).ravel()
    a -= a.mean(); n = np.linalg.norm(a)
    return a / n if n else a

def match(v, refs):
    """refs: {nome: [vetores]}. Retorna [(score, nome)] ordenado."""
    res = []
    for n, L in refs.items():
        res.append((max(float(np.dot(v, np.asarray(r))) for r in L), n))
    return sorted(res, reverse=True)

def read_grid(img, words, refs):
    """Retorna (cards, colp, rowp) com cards = [dict(cx,ty,lv,vec,best,score,second)]."""
    cards, colp, rowp = find_cards(words)
    out = []
    for cx, ty, lv, h in cards:
        v = vec(portrait(img, cx, ty, colp, rowp))
        m = match(v, refs) if refs else []
        out.append(dict(cx=cx, ty=ty, lv=lv, vec=v, best=m[0][1] if m else None,
                        score=m[0][0] if m else 0, second=m[1][0] if len(m) > 1 else 0))
    return out, colp, rowp
